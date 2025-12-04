-- ==========================================
-- MIGRATION 010: Unificar Sistema de Escopo WhatsApp
-- Descrição: Remove campos antigos e migra para sistema novo de multi-tenancy
-- Data: 2025-12-03
-- Dependências: 008_add_scopes_to_modules.sql, 009_scope_check_functions.sql
-- ==========================================

-- ==========================================
-- PASSO 1: Converter dados antigos para novo sistema
-- ==========================================

-- Função para migrar dados de instance_scope para scope_set_id
CREATE OR REPLACE FUNCTION migrate_whatsapp_instance_scopes()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_instance RECORD;
  v_scope_set_id UUID;
  v_org_group_id UUID;
BEGIN
  -- Pegar o primeiro org_group disponível (ou criar se não existir)
  SELECT id INTO v_org_group_id 
  FROM core_hub_org_groups 
  LIMIT 1;
  
  -- Se não existir nenhum grupo, criar um padrão
  IF v_org_group_id IS NULL THEN
    INSERT INTO core_hub_org_groups (name, code, status)
    VALUES ('Grupo Principal', 'MAIN', 'active')
    RETURNING id INTO v_org_group_id;
    
    RAISE NOTICE 'Criado org_group padrão: %', v_org_group_id;
  END IF;

  -- Processar cada instância que tem instance_scope definido
  FOR v_instance IN 
    SELECT id, instance_name, instance_scope, company_id, user_access_type, allowed_roles, allowed_users
    FROM mod_comercial_atendimento_whatsapp_instances
    WHERE instance_scope IS NOT NULL
  LOOP
    RAISE NOTICE 'Processando instância: % (scope: %)', v_instance.instance_name, v_instance.instance_scope;
    
    -- CASO 1: instance_scope = 'global'
    IF v_instance.instance_scope = 'global' THEN
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = NULL,
        is_global = true,
        effective_scope = 'global'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GLOBAL';
    
    -- CASO 2: instance_scope = 'company' (empresa específica)
    ELSIF v_instance.instance_scope = 'company' AND v_instance.company_id IS NOT NULL THEN
      -- Criar ou encontrar scope_set para esta empresa
      SELECT id INTO v_scope_set_id
      FROM core_hub_scope_sets
      WHERE code = 'whatsapp_' || v_instance.instance_name
      LIMIT 1;
      
      -- Se não existir, criar
      IF v_scope_set_id IS NULL THEN
        INSERT INTO core_hub_scope_sets (
          org_group_id,
          code,
          name,
          description
        ) VALUES (
          v_org_group_id,
          'whatsapp_' || v_instance.instance_name,
          'Scope - WhatsApp ' || v_instance.instance_name,
          'Escopo automático criado na migração para empresa específica'
        ) RETURNING id INTO v_scope_set_id;
        
        -- Adicionar a empresa ao scope_set
        INSERT INTO core_hub_scope_set_members (
          scope_set_id,
          org_group_id,
          company_id
        ) VALUES (
          v_scope_set_id,
          v_org_group_id,
          v_instance.company_id
        );
        
        RAISE NOTICE '  → Criado scope_set: % para company: %', v_scope_set_id, v_instance.company_id;
      END IF;
      
      -- Atualizar instância
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = v_scope_set_id,
        is_global = false,
        effective_scope = 'per_company'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como PER_COMPANY';
    
    -- CASO 3: instance_scope = 'group'
    ELSIF v_instance.instance_scope = 'group' THEN
      -- Se já tinha scope_set_id definido, manter
      -- Se não tinha, marcar como global temporariamente
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        is_global = CASE 
          WHEN scope_set_id IS NULL THEN true 
          ELSE false 
        END,
        effective_scope = CASE 
          WHEN scope_set_id IS NULL THEN 'global'
          ELSE 'hybrid'
        END
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GROUP/HYBRID';
    
    -- CASO DEFAULT: marcar como global
    ELSE
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = NULL,
        is_global = true,
        effective_scope = 'global'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GLOBAL (default)';
    END IF;
  END LOOP;
  
  RAISE NOTICE 'Migração de escopos concluída!';
END;
$$;

COMMENT ON FUNCTION migrate_whatsapp_instance_scopes IS 
  'Migra dados de instance_scope/company_id para scope_set_id/is_global';

-- Executar a migração
SELECT migrate_whatsapp_instance_scopes();

-- ==========================================
-- PASSO 2: Garantir que todas as instâncias têm valores no sistema novo
-- ==========================================

-- Preencher valores padrão para instâncias que não foram migradas
UPDATE mod_comercial_atendimento_whatsapp_instances
SET 
  is_global = COALESCE(is_global, true),
  effective_scope = COALESCE(effective_scope, 'global')
WHERE is_global IS NULL OR effective_scope IS NULL;

-- ==========================================
-- PASSO 3: Remover campos do sistema antigo
-- ==========================================

-- Remover campos obsoletos
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  DROP COLUMN IF EXISTS instance_scope,
  DROP COLUMN IF EXISTS user_access_type,
  DROP COLUMN IF EXISTS allowed_roles,
  DROP COLUMN IF EXISTS allowed_users;

-- Remover também o company_id direto (agora usa scope_set_id)
-- ATENÇÃO: Só remover se não for usado em outros lugares
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  DROP COLUMN IF EXISTS company_id;

-- ==========================================
-- PASSO 4: Garantir constraints e defaults
-- ==========================================

-- Garantir que is_global e effective_scope não podem ser NULL
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ALTER COLUMN is_global SET NOT NULL,
  ALTER COLUMN is_global SET DEFAULT true,
  ALTER COLUMN effective_scope SET NOT NULL,
  ALTER COLUMN effective_scope SET DEFAULT 'global';

-- ==========================================
-- PASSO 5: Atualizar comentários
-- ==========================================

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.scope_set_id IS 
  'ID do Scope Set que define quais empresas/grupos podem usar esta instância. NULL = global.';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.is_global IS 
  'Se true, a instância está disponível para todas as empresas do sistema.';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.effective_scope IS 
  'Escopo efetivo da instância: global (todas), per_company (uma empresa), per_unit (uma unidade), hybrid (grupo customizado).';

-- ==========================================
-- PASSO 6: Criar índices otimizados
-- ==========================================

-- Índice para consultas por escopo global
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_is_global 
  ON mod_comercial_atendimento_whatsapp_instances(is_global) 
  WHERE is_global = true;

-- Índice para consultas por effective_scope
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_effective_scope 
  ON mod_comercial_atendimento_whatsapp_instances(effective_scope);

-- ==========================================
-- PASSO 7: Atualizar RLS Policies
-- ==========================================

-- Remover policies antigas que usavam company_id
DROP POLICY IF EXISTS "whatsapp_instances_select_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_insert_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_update_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_delete_policy" ON mod_comercial_atendimento_whatsapp_instances;

-- Criar novas policies usando o sistema de scopes
CREATE POLICY "whatsapp_instances_select_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (
    -- Instâncias globais são visíveis para todos
    is_global = true
    OR
    -- Instâncias com scope_set: verificar se usuário tem acesso
    check_user_has_scope_access(scope_set_id, is_global)
  );

CREATE POLICY "whatsapp_instances_insert_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR INSERT
  WITH CHECK (
    -- Apenas admins podem criar instâncias
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "whatsapp_instances_update_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR UPDATE
  USING (
    -- Admins podem atualizar qualquer instância
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "whatsapp_instances_delete_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR DELETE
  USING (
    -- Apenas superadmins podem deletar
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- ==========================================
-- FINALIZAÇÃO
-- ==========================================

-- Limpar função temporária
DROP FUNCTION IF EXISTS migrate_whatsapp_instance_scopes();

-- Log final
DO $$
BEGIN
  RAISE NOTICE '✅ Migration 010 concluída: Sistema de escopo WhatsApp unificado!';
  RAISE NOTICE '   - Campos antigos removidos: instance_scope, user_access_type, allowed_roles, allowed_users, company_id';
  RAISE NOTICE '   - Sistema novo ativo: scope_set_id, is_global, effective_scope';
  RAISE NOTICE '   - RLS Policies atualizadas para usar check_user_has_scope_access()';
END $$;

