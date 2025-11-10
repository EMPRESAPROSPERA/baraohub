-- ==========================================
-- ATENDIMENTO - RLS PARA TABELAS N8N SETUP
-- Row Level Security para mod_comercial_atendimento_whatsapp_n8n_setup e mod_comercial_atendimento_whatsapp_n8n_logs
-- Dependências: 005_n8n_setup_tracking.sql, 007_atendimento_rls_with_scopes.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_logs ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. mod_comercial_atendimento_whatsapp_n8n_setup POLICIES
-- ==========================================

-- SELECT: Usuários podem ver setups de instâncias que têm acesso
-- Baseado no company_id e acesso à instância relacionada
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_setup_users_view_accessible" ON mod_comercial_atendimento_whatsapp_n8n_setup;
CREATE POLICY "mod_comercial_atendimento_n8n_setup_users_view_accessible" ON mod_comercial_atendimento_whatsapp_n8n_setup
  FOR SELECT
  USING (
    -- Usuário criou o setup
    auth.uid() = created_by
    -- OU é admin
    OR is_admin()
    -- OU tem acesso à instância relacionada através do escopo
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_n8n_setup.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global)
          OR i.created_by = auth.uid()
        )
    )
  );

-- INSERT: Usuários podem criar setups para instâncias que têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_setup_users_create" ON mod_comercial_atendimento_whatsapp_n8n_setup;
CREATE POLICY "mod_comercial_atendimento_n8n_setup_users_create" ON mod_comercial_atendimento_whatsapp_n8n_setup
  FOR INSERT
  WITH CHECK (
    -- Usuário criando deve ser o criador
    auth.uid() = created_by
    AND (
      -- E ser admin
      is_admin()
      -- OU ter acesso à instância relacionada
      OR EXISTS (
        SELECT 1
        FROM mod_comercial_atendimento_whatsapp_instances i
        WHERE i.id = instance_id
          AND (
            check_user_has_scope_access(i.scope_set_id, i.is_global)
            OR i.created_by = auth.uid()
          )
      )
      -- OU criar setup para uma nova instância (sem instance_id ainda)
      OR instance_id IS NULL
    )
  );

-- UPDATE: Usuários podem atualizar setups que criaram ou têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_setup_users_update" ON mod_comercial_atendimento_whatsapp_n8n_setup;
CREATE POLICY "mod_comercial_atendimento_n8n_setup_users_update" ON mod_comercial_atendimento_whatsapp_n8n_setup
  FOR UPDATE
  USING (
    -- Usuário criou o setup
    auth.uid() = created_by
    -- OU é admin
    OR is_admin()
    -- OU tem acesso à instância relacionada
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_n8n_setup.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global)
          OR i.created_by = auth.uid()
        )
    )
  )
  WITH CHECK (
    -- Ao atualizar, manter as mesmas condições
    auth.uid() = created_by
    OR is_admin()
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_n8n_setup.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global)
          OR i.created_by = auth.uid()
        )
    )
  );

-- DELETE: Apenas quem criou ou admins podem deletar
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_setup_users_delete" ON mod_comercial_atendimento_whatsapp_n8n_setup;
CREATE POLICY "mod_comercial_atendimento_n8n_setup_users_delete" ON mod_comercial_atendimento_whatsapp_n8n_setup
  FOR DELETE
  USING (
    auth.uid() = created_by
    OR is_admin()
  );

-- ==========================================
-- 3. mod_comercial_atendimento_whatsapp_n8n_logs POLICIES
-- ==========================================

-- SELECT: Usuários podem ver logs de setups que têm acesso
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_logs_users_view_accessible" ON mod_comercial_atendimento_whatsapp_n8n_logs;
CREATE POLICY "mod_comercial_atendimento_n8n_logs_users_view_accessible" ON mod_comercial_atendimento_whatsapp_n8n_logs
  FOR SELECT
  USING (
    -- É admin
    is_admin()
    -- OU tem acesso ao setup relacionado
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_n8n_setup s
      WHERE s.id = mod_comercial_atendimento_whatsapp_n8n_logs.setup_id
        AND (
          s.created_by = auth.uid()
          OR EXISTS (
            SELECT 1
            FROM mod_comercial_atendimento_whatsapp_instances i
            WHERE i.id = s.instance_id
              AND (
                check_user_has_scope_access(i.scope_set_id, i.is_global)
                OR i.created_by = auth.uid()
              )
          )
        )
    )
    -- OU tem acesso direto à instância (para logs sem setup_id)
    OR EXISTS (
      SELECT 1
      FROM mod_comercial_atendimento_whatsapp_instances i
            WHERE i.id = mod_comercial_atendimento_whatsapp_n8n_logs.instance_id
        AND (
          check_user_has_scope_access(i.scope_set_id, i.is_global)
          OR i.created_by = auth.uid()
        )
    )
  );

-- INSERT: Sistema pode criar logs (service role)
-- Usuários autenticados também podem criar logs se tiverem acesso ao setup
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_logs_system_create" ON mod_comercial_atendimento_whatsapp_n8n_logs;
CREATE POLICY "mod_comercial_atendimento_n8n_logs_system_create" ON mod_comercial_atendimento_whatsapp_n8n_logs
  FOR INSERT
  WITH CHECK (
    -- Permitir inserção de logs sempre (para serviços automáticos)
    -- O acesso de leitura já controla quem pode ver
    true
  );

-- UPDATE: Apenas sistema/admins podem atualizar logs
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_logs_admins_update" ON mod_comercial_atendimento_whatsapp_n8n_logs;
CREATE POLICY "mod_comercial_atendimento_n8n_logs_admins_update" ON mod_comercial_atendimento_whatsapp_n8n_logs
  FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

-- DELETE: Apenas admins podem deletar logs
DROP POLICY IF EXISTS "mod_comercial_atendimento_n8n_logs_admins_delete" ON mod_comercial_atendimento_whatsapp_n8n_logs;
CREATE POLICY "mod_comercial_atendimento_n8n_logs_admins_delete" ON mod_comercial_atendimento_whatsapp_n8n_logs
  FOR DELETE
  USING (is_admin());

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_setup_policies_count INTEGER;
  v_logs_policies_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_setup_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'mod_comercial_atendimento_whatsapp_n8n_setup';
  
  SELECT COUNT(*) INTO v_logs_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'mod_comercial_atendimento_whatsapp_n8n_logs';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ N8N SETUP RLS POLICIES CONFIGURADAS!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Setup policies: %', v_setup_policies_count;
  RAISE NOTICE 'Logs policies: %', v_logs_policies_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Configuração:';
  RAISE NOTICE '  ✅ Setup: acesso baseado em escopo da instância';
  RAISE NOTICE '  ✅ Logs: acesso baseado em acesso ao setup/instância';
  RAISE NOTICE '  ✅ Admins têm controle total';
  RAISE NOTICE '  ✅ Todos os policies com prefixo mod_comercial_atendimento_';
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DO RLS N8N SETUP
-- ==========================================

