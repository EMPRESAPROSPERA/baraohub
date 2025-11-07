-- ==========================================
-- MIGRATION 009: Funções de Validação de Escopo
-- Descrição: Functions helpers para verificar acesso a scopes em RLS policies
-- Data: 2025-10-28
-- Dependências: 007_hub_multi_tenancy.sql, 008_add_scopes_to_modules.sql
-- ==========================================

-- ==========================================
-- 1. FUNCTION: Verificar Acesso ao Scope
-- Usada pelas RLS policies para validar se usuário tem acesso
-- ==========================================

CREATE OR REPLACE FUNCTION check_user_has_scope_access(
  p_scope_set_id UUID,
  p_is_global BOOLEAN
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_user_company_id UUID;
  v_has_access BOOLEAN;
BEGIN
  -- Se recurso é global, todos têm acesso
  IF p_is_global = true OR p_scope_set_id IS NULL THEN
    RETURN true;
  END IF;
  
  -- SuperAdmin sempre tem acesso
  IF EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  ) THEN
    RETURN true;
  END IF;
  
  -- Pegar company_id do usuário logado
  SELECT company_id INTO v_user_company_id
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  IF v_user_company_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- Verificar se a empresa do usuário está no scope_set
  SELECT EXISTS (
    SELECT 1 
    FROM core_hub_scope_set_members ssm
    WHERE ssm.scope_set_id = p_scope_set_id
      AND (
        ssm.company_id = v_user_company_id
        OR ssm.org_group_id IN (
          SELECT org_group_id 
          FROM core_hub_companies 
          WHERE id = v_user_company_id
        )
        OR ssm.business_unit_id IN (
          SELECT id 
          FROM core_hub_business_units 
          WHERE company_id = v_user_company_id
        )
      )
  ) INTO v_has_access;
  
  RETURN v_has_access;
END;
$$;

COMMENT ON FUNCTION check_user_has_scope_access IS 
  'Verifica se o usuário atual tem acesso a um recurso baseado no scope_set. ' ||
  'Retorna true se: recurso é global, usuário é superadmin, ou empresa do usuário está no scope_set.';

-- ==========================================
-- 2. FUNCTION: Obter Scope Efetivo de um Recurso
-- Retorna informações detalhadas sobre o escopo
-- ==========================================

CREATE OR REPLACE FUNCTION get_resource_scope_info(
  p_scope_set_id UUID,
  p_is_global BOOLEAN,
  p_effective_scope hub_tenant_scope
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_result JSONB;
  v_companies JSONB;
  v_groups JSONB;
  v_units JSONB;
BEGIN
  -- Se global, retornar info básica
  IF p_is_global = true OR p_scope_set_id IS NULL THEN
    RETURN jsonb_build_object(
      'type', 'global',
      'scope_set_id', NULL,
      'description', 'Visível para todas as empresas',
      'companies', '[]'::JSONB,
      'groups', '[]'::JSONB,
      'units', '[]'::JSONB
    );
  END IF;
  
  -- Buscar empresas do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', c.legal_name,
    'trade_name', c.trade_name
  )), '[]'::JSONB)
  INTO v_companies
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_companies c ON c.id = ssm.company_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.company_id IS NOT NULL;
  
  -- Buscar grupos do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'code', g.code
  )), '[]'::JSONB)
  INTO v_groups
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_org_groups g ON g.id = ssm.org_group_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.org_group_id IS NOT NULL;
  
  -- Buscar unidades do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', u.id,
    'name', u.name,
    'code', u.code
  )), '[]'::JSONB)
  INTO v_units
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_business_units u ON u.id = ssm.business_unit_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.business_unit_id IS NOT NULL;
  
  -- Montar resultado
  RETURN jsonb_build_object(
    'type', p_effective_scope,
    'scope_set_id', p_scope_set_id,
    'description', format('Escopo: %s', p_effective_scope),
    'companies', v_companies,
    'groups', v_groups,
    'units', v_units
  );
END;
$$;

COMMENT ON FUNCTION get_resource_scope_info IS 
  'Retorna informações detalhadas sobre o escopo de um recurso (empresas, grupos, unidades incluídas)';

-- ==========================================
-- 3. FUNCTION: Validar Criação com Escopo
-- Garante que usuário pode criar recurso no escopo especificado
-- ==========================================

CREATE OR REPLACE FUNCTION validate_scope_creation(
  p_scope_set_id UUID,
  p_is_global BOOLEAN
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_user_role TEXT;
BEGIN
  -- Pegar role do usuário
  SELECT role INTO v_user_role
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  -- SuperAdmin pode criar em qualquer escopo
  IF v_user_role = 'superadmin' THEN
    RETURN true;
  END IF;
  
  -- Recursos globais só podem ser criados por superadmin
  IF p_is_global = true THEN
    RETURN v_user_role = 'superadmin';
  END IF;
  
  -- Para scopes específicos, verificar se usuário tem acesso
  IF p_scope_set_id IS NOT NULL THEN
    RETURN check_user_has_scope_access(p_scope_set_id, false);
  END IF;
  
  -- Default: permitir (será controlado por outras policies)
  RETURN true;
END;
$$;

COMMENT ON FUNCTION validate_scope_creation IS 
  'Valida se usuário pode criar recurso no escopo especificado. ' ||
  'SuperAdmin pode criar em qualquer escopo. Recursos globais só por superadmin.';

-- ==========================================
-- 4. FUNCTION: Sincronizar Escopo de Recursos Filhos
-- Propaga scope do pai para filhos automaticamente
-- ==========================================

CREATE OR REPLACE FUNCTION sync_scope_from_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_parent_scope_id UUID;
  v_parent_is_global BOOLEAN;
  v_parent_effective_scope hub_tenant_scope;
  v_parent_table TEXT;
  v_parent_id_column TEXT;
BEGIN
  -- Detectar qual é a tabela pai baseado no trigger
  -- Será configurado por trigger específico
  
  -- Exemplo: funnel_stages herda de funnels
  IF TG_TABLE_NAME = 'mod_comercial_crm_funnel_stages' THEN
    SELECT scope_set_id, is_global, effective_scope
    INTO v_parent_scope_id, v_parent_is_global, v_parent_effective_scope
    FROM mod_comercial_crm_funnels
    WHERE id = NEW.funnel_id;
    
    NEW.scope_set_id := v_parent_scope_id;
    NEW.is_global := v_parent_is_global;
    NEW.effective_scope := v_parent_effective_scope;
  END IF;
  
  -- Exemplo: negocios dados_proposta herda de negocios
  IF TG_TABLE_NAME = 'mod_comercial_crm_dados_proposta_cliente' THEN
    SELECT scope_set_id, is_global, effective_scope
    INTO v_parent_scope_id, v_parent_is_global, v_parent_effective_scope
    FROM mod_comercial_crm_negocios
    WHERE id = NEW.id;
    
    NEW.scope_set_id := v_parent_scope_id;
    NEW.is_global := v_parent_is_global;
    NEW.effective_scope := v_parent_effective_scope;
  END IF;
  
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION sync_scope_from_parent IS 
  'Sincroniza automaticamente o escopo de recursos filhos com seus pais. ' ||
  'Usado em triggers para propagar scope_set_id, is_global, effective_scope.';

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ MIGRATION 009 COMPLETA!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Funções criadas:';
  RAISE NOTICE '  1. check_user_has_scope_access()';
  RAISE NOTICE '  2. get_resource_scope_info()';
  RAISE NOTICE '  3. validate_scope_creation()';
  RAISE NOTICE '  4. sync_scope_from_parent()';
  RAISE NOTICE '';
  RAISE NOTICE 'Próximo passo: Migration 010 (migrar dados para global)';
  RAISE NOTICE 'Depois: Atualizar RLS policies dos módulos';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DA MIGRATION 009
-- ==========================================
-- 4 funções helper criadas para gerenciamento de escopos
-- Prontas para uso nas RLS policies
-- Sistema preparado para multi-tenancy flexível
-- ==========================================














