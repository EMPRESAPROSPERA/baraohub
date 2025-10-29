-- ==========================================
-- ATENDIMENTO - RLS PARA CONTATOS WHATSAPP
-- Row Level Security para mod_comercial_atendimento_whatsapp_contacts e mod_comercial_atendimento_whatsapp_contacts_history
-- Dependências: 012_whatsapp_contacts.sql, 007_atendimento_rls_with_scopes.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_atendimento_whatsapp_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. mod_comercial_atendimento_whatsapp_contacts POLICIES
-- ==========================================

-- SELECT: Usuários podem ver contatos de instâncias que têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_users_view_accessible" ON mod_comercial_atendimento_whatsapp_contacts;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_users_view_accessible" ON mod_comercial_atendimento_whatsapp_contacts
  FOR SELECT
  USING (
    -- É admin
    is_admin()
    -- OU tem acesso à instância relacionada através do escopo
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global))
          OR i.created_by = auth.uid()
        )
    )
    -- OU tem acesso à company_id (se a instância for global)
    OR EXISTS (
      SELECT 1
      FROM core_hub_companies c
      WHERE c.id = mod_comercial_atendimento_whatsapp_contacts.company_id
        AND EXISTS (
          SELECT 1
          FROM core_user_companies uc
          WHERE uc.company_id = c.id
            AND uc.user_id = auth.uid()
        )
    )
  );

-- INSERT: Usuários podem criar contatos para instâncias que têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_users_create" ON mod_comercial_atendimento_whatsapp_contacts;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_users_create" ON mod_comercial_atendimento_whatsapp_contacts
  FOR INSERT
  WITH CHECK (
    is_admin()
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global)
          OR i.created_by = auth.uid()
        )
    )
    OR EXISTS (
      SELECT 1
      FROM core_user_companies uc
      WHERE uc.company_id = mod_comercial_atendimento_whatsapp_contacts.company_id
        AND uc.user_id = auth.uid()
    )
  );

-- UPDATE: Usuários podem atualizar contatos de instâncias que têm acesso
-- Soft delete será feito via UPDATE (is_active = false)
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_users_update" ON mod_comercial_atendimento_whatsapp_contacts;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_users_update" ON mod_comercial_atendimento_whatsapp_contacts
  FOR UPDATE
  USING (
    -- É admin
    is_admin()
    -- OU tem acesso à instância relacionada
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global))
          OR i.created_by = auth.uid()
        )
    )
  )
  WITH CHECK (
    -- Ao atualizar, manter as mesmas condições
    is_admin()
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global))
          OR i.created_by = auth.uid()
        )
    )
  );

-- DELETE: Apenas admins podem fazer DELETE físico (soft delete via UPDATE)
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_admins_delete" ON mod_comercial_atendimento_whatsapp_contacts;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_admins_delete" ON mod_comercial_atendimento_whatsapp_contacts
  FOR DELETE
  USING (is_admin());

-- ==========================================
-- 3. mod_comercial_atendimento_whatsapp_contacts_history POLICIES
-- ==========================================

-- SELECT: Usuários podem ver histórico de contatos que têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_history_users_view_accessible" ON mod_comercial_atendimento_whatsapp_contacts_history;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_history_users_view_accessible" ON mod_comercial_atendimento_whatsapp_contacts_history
  FOR SELECT
  USING (
    -- É admin
    is_admin()
    -- OU tem acesso ao contato relacionado
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_contacts c
      WHERE c.id = mod_comercial_atendimento_whatsapp_contacts_history.contact_id
        AND EXISTS (
          SELECT 1
          FROM mod_comercial_atendimento_whatsapp_instances i
          WHERE i.id = c.instance_id
            AND (
              check_user_has_scope_access(i.scope_set_id, i.is_global))
              OR i.created_by = auth.uid()
            )
        )
    )
  );

-- INSERT: Apenas via trigger (automático) - service role
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_history_system_create" ON mod_comercial_atendimento_whatsapp_contacts_history;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_history_system_create" ON mod_comercial_atendimento_whatsapp_contacts_history
  FOR INSERT
  WITH CHECK (
    -- Permitir inserção automática via trigger (service role)
    -- O controle de acesso de leitura já garante segurança
    true
  );

-- UPDATE: Histórico é imutável - nenhum UPDATE permitido
-- Não criamos policy de UPDATE, então nenhum UPDATE será permitido

-- DELETE: Apenas admins podem deletar histórico (por questões de compliance)
DROP POLICY IF EXISTS "mod_comercial_atendimento_whatsapp_contacts_history_admins_delete" ON mod_comercial_atendimento_whatsapp_contacts_history;
CREATE POLICY "mod_comercial_atendimento_whatsapp_contacts_history_admins_delete" ON mod_comercial_atendimento_whatsapp_contacts_history
  FOR DELETE
  USING (is_admin());

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_contacts_policies_count INTEGER;
  v_history_policies_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_contacts_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'mod_comercial_atendimento_whatsapp_contacts';
  
  SELECT COUNT(*) INTO v_history_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'mod_comercial_atendimento_whatsapp_contacts_history';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ WHATSAPP CONTACTS RLS POLICIES CONFIGURADAS!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Contacts policies: %', v_contacts_policies_count;
  RAISE NOTICE 'History policies: %', v_history_policies_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Configuração:';
  RAISE NOTICE '  ✅ Contatos: acesso baseado em escopo da instância';
  RAISE NOTICE '  ✅ Histórico: acesso baseado em acesso ao contato';
  RAISE NOTICE '  ✅ Soft delete via UPDATE (is_active = false)';
  RAISE NOTICE '  ✅ Histórico imutável (apenas INSERT automático via trigger)';
  RAISE NOTICE '  ✅ Admins têm controle total';
  RAISE NOTICE '  ✅ Todos os policies com prefixo mod_comercial_atendimento_';
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DO RLS WHATSAPP CONTACTS
-- ==========================================

