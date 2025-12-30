-- ==========================================
-- MIGRATION: Atualizar RLS Policy para incluir hub_company_id
-- Data: 2025-12-21
-- Descrição: Adiciona verificação de hub_company_id direto na RLS policy
-- ==========================================

-- Atualizar função check_user_has_scope_access para também verificar hub_company_id
CREATE OR REPLACE FUNCTION check_user_has_scope_access(
  p_scope_set_id UUID,
  p_is_global BOOLEAN,
  p_hub_company_id UUID DEFAULT NULL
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
  IF p_is_global = true OR (p_scope_set_id IS NULL AND p_hub_company_id IS NULL) THEN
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
  
  -- Se hub_company_id foi fornecido diretamente, verificar se corresponde
  IF p_hub_company_id IS NOT NULL THEN
    RETURN p_hub_company_id = v_user_company_id;
  END IF;
  
  -- Se tem scope_set_id, verificar se a empresa do usuário está no scope_set
  IF p_scope_set_id IS NOT NULL THEN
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
  END IF;
  
  -- Default: sem acesso
  RETURN false;
END;
$$;

COMMENT ON FUNCTION check_user_has_scope_access IS 
  'Verifica se o usuário atual tem acesso a um recurso baseado no scope_set ou hub_company_id. ' ||
  'Retorna true se: recurso é global, usuário é superadmin, hub_company_id corresponde, ou empresa do usuário está no scope_set.';

-- Atualizar RLS Policy para incluir verificação de hub_company_id
DROP POLICY IF EXISTS "whatsapp_instances_select_policy" ON mod_comercial_atendimento_whatsapp_instances;

CREATE POLICY "whatsapp_instances_select_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (
    -- Instâncias globais são visíveis para todos
    is_global = true
    OR
    -- SuperAdmin vê tudo
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role = 'superadmin'
    )
    OR
    -- Instâncias com hub_company_id direto: verificar se corresponde à empresa do usuário
    (
      hub_company_id IS NOT NULL 
      AND hub_company_id IN (
        SELECT company_id FROM core_profiles WHERE user_id = auth.uid()
      )
    )
    OR
    -- Instâncias com scope_set: verificar se usuário tem acesso
    check_user_has_scope_access(scope_set_id, is_global, hub_company_id)
  );

COMMENT ON POLICY "whatsapp_instances_select_policy" ON mod_comercial_atendimento_whatsapp_instances IS 
  'Permite acesso se: instância é global, usuário é superadmin, hub_company_id corresponde à empresa do usuário, ou usuário tem acesso via scope_set.';











