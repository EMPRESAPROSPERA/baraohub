-- ==========================================
-- CRM ROW LEVEL SECURITY com SCOPES
-- Substituindo policies antigas para suportar multi-tenancy flexível
-- Dependências: 001_crm_schema.sql, 009_scope_check_functions.sql
-- Data: 2025-10-28
-- ==========================================

-- ==========================================
-- 1. LIMPAR POLICIES ANTIGAS
-- ==========================================

-- Funnels
DROP POLICY IF EXISTS "Users view corporate funnels" ON mod_comercial_crm_funnels;
DROP POLICY IF EXISTS "Users create own funnels" ON mod_comercial_crm_funnels;
DROP POLICY IF EXISTS "Users update funnels" ON mod_comercial_crm_funnels;
DROP POLICY IF EXISTS "Users delete own funnels" ON mod_comercial_crm_funnels;

-- Funnel Stages
DROP POLICY IF EXISTS "Users view funnel stages" ON mod_comercial_crm_funnel_stages;
DROP POLICY IF EXISTS "Funnel owners manage stages" ON mod_comercial_crm_funnel_stages;

-- Companies
DROP POLICY IF EXISTS "Users view accessible companies" ON mod_comercial_crm_companies;
DROP POLICY IF EXISTS "Users create companies" ON mod_comercial_crm_companies;
DROP POLICY IF EXISTS "Users manage own companies" ON mod_comercial_crm_companies;

-- Negocios
DROP POLICY IF EXISTS "Users view accessible negocios" ON mod_comercial_crm_negocios;
DROP POLICY IF EXISTS "Users create negocios" ON mod_comercial_crm_negocios;
DROP POLICY IF EXISTS "Users update assigned negocios" ON mod_comercial_crm_negocios;
DROP POLICY IF EXISTS "Users delete negocios" ON mod_comercial_crm_negocios;

-- Deals
DROP POLICY IF EXISTS "Users view accessible deals" ON mod_comercial_crm_deals;
DROP POLICY IF EXISTS "Users create deals" ON mod_comercial_crm_deals;
DROP POLICY IF EXISTS "Users update assigned deals" ON mod_comercial_crm_deals;
DROP POLICY IF EXISTS "Users delete deals" ON mod_comercial_crm_deals;

-- Demais tabelas
DROP POLICY IF EXISTS "Users view own proposta dados" ON mod_comercial_crm_dados_proposta_cliente;
DROP POLICY IF EXISTS "Users manage own proposta dados" ON mod_comercial_crm_dados_proposta_cliente;
DROP POLICY IF EXISTS "Users view related activity logs" ON mod_comercial_crm_activity_log;
DROP POLICY IF EXISTS "Users create activity logs" ON mod_comercial_crm_activity_log;
DROP POLICY IF EXISTS "Users view accessible tasks" ON mod_comercial_crm_tasks;
DROP POLICY IF EXISTS "Users manage assigned tasks" ON mod_comercial_crm_tasks;
DROP POLICY IF EXISTS "Users view accessible contacts" ON mod_comercial_crm_scheduled_contacts;
DROP POLICY IF EXISTS "Users manage assigned contacts" ON mod_comercial_crm_scheduled_contacts;
DROP POLICY IF EXISTS "Users manage own mappings" ON mod_comercial_crm_import_stage_mapping;
DROP POLICY IF EXISTS "Users manage own sequences" ON mod_comercial_crm_activity_sequences;
DROP POLICY IF EXISTS "Users manage sequence steps" ON mod_comercial_crm_sequence_steps;

-- ==========================================
-- 2. FUNNELS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible funnels" ON mod_comercial_crm_funnels
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users create funnels with scope" ON mod_comercial_crm_funnels
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users update accessible funnels" ON mod_comercial_crm_funnels
  FOR UPDATE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

CREATE POLICY "Users delete accessible funnels" ON mod_comercial_crm_funnels
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 3. FUNNEL_STAGES - Policies com Scope (herda do funnel)
-- ==========================================

CREATE POLICY "Users view accessible stages" ON mod_comercial_crm_funnel_stages
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR EXISTS (
      SELECT 1 FROM mod_comercial_crm_funnels f
      WHERE f.id = mod_comercial_crm_funnel_stages.funnel_id
      AND (f.user_id = auth.uid() OR check_user_has_scope_access(f.scope_set_id, f.is_global))
    )
    OR is_admin()
  );

CREATE POLICY "Funnel owners manage stages with scope" ON mod_comercial_crm_funnel_stages
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_crm_funnels f
      WHERE f.id = mod_comercial_crm_funnel_stages.funnel_id
      AND (f.user_id = auth.uid() OR is_admin())
      AND check_user_has_scope_access(f.scope_set_id, f.is_global)
    )
  );

-- ==========================================
-- 4. COMPANIES - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible companies" ON mod_comercial_crm_companies
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users create companies with scope" ON mod_comercial_crm_companies
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users update accessible companies" ON mod_comercial_crm_companies
  FOR UPDATE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

CREATE POLICY "Users delete accessible companies" ON mod_comercial_crm_companies
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 5. NEGOCIOS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible negocios" ON mod_comercial_crm_negocios
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
    OR has_permission('can_see_all_deals')
  );

CREATE POLICY "Users create negocios with scope" ON mod_comercial_crm_negocios
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND validate_scope_creation(scope_set_id, is_global)
    AND has_permission('can_access_crm')
  );

CREATE POLICY "Users update accessible negocios" ON mod_comercial_crm_negocios
  FOR UPDATE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    AND (auth.uid() = created_by OR auth.uid() = assigned_to OR is_admin())
  );

CREATE POLICY "Users delete accessible negocios" ON mod_comercial_crm_negocios
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = created_by)
    OR is_admin()
  );

-- ==========================================
-- 6. DEALS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible deals" ON mod_comercial_crm_deals
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

CREATE POLICY "Users create deals with scope" ON mod_comercial_crm_deals
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users update accessible deals" ON mod_comercial_crm_deals
  FOR UPDATE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    AND (auth.uid() = created_by OR auth.uid() = assigned_to OR is_admin())
  );

CREATE POLICY "Users delete accessible deals" ON mod_comercial_crm_deals
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = created_by)
    OR is_admin()
  );

-- ==========================================
-- 7. DADOS_PROPOSTA_CLIENTE - Policies com Scope (herda do negocio)
-- ==========================================

CREATE POLICY "Users view accessible proposta dados" ON mod_comercial_crm_dados_proposta_cliente
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users manage accessible proposta dados" ON mod_comercial_crm_dados_proposta_cliente
  FOR ALL
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 8. ACTIVITY_LOG - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible activity logs" ON mod_comercial_crm_activity_log
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = created_by
    OR is_admin()
  );

CREATE POLICY "Users create activity logs" ON mod_comercial_crm_activity_log
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- 9. TASKS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible tasks" ON mod_comercial_crm_tasks
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

CREATE POLICY "Users manage accessible tasks" ON mod_comercial_crm_tasks
  FOR ALL
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    AND (auth.uid() = assigned_to OR auth.uid() = created_by OR is_admin())
  );

-- ==========================================
-- 10. SCHEDULED_CONTACTS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible contacts" ON mod_comercial_crm_scheduled_contacts
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

CREATE POLICY "Users manage accessible contacts" ON mod_comercial_crm_scheduled_contacts
  FOR ALL
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    AND (auth.uid() = assigned_to OR auth.uid() = created_by OR is_admin())
  );

-- ==========================================
-- 11. IMPORT_STAGE_MAPPING - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible mappings" ON mod_comercial_crm_import_stage_mapping
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users manage accessible mappings" ON mod_comercial_crm_import_stage_mapping
  FOR ALL
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 12. ACTIVITY_SEQUENCES - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible sequences" ON mod_comercial_crm_activity_sequences
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users manage accessible sequences" ON mod_comercial_crm_activity_sequences
  FOR ALL
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 13. SEQUENCE_STEPS - Policies com Scope (herda da sequence)
-- ==========================================

CREATE POLICY "Users view accessible sequence steps" ON mod_comercial_crm_sequence_steps
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR EXISTS (
      SELECT 1 FROM mod_comercial_crm_activity_sequences seq
      WHERE seq.id = mod_comercial_crm_sequence_steps.sequence_id
      AND (seq.user_id = auth.uid() OR is_admin())
    )
  );

CREATE POLICY "Users manage accessible sequence steps" ON mod_comercial_crm_sequence_steps
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_crm_activity_sequences seq
      WHERE seq.id = mod_comercial_crm_sequence_steps.sequence_id
      AND check_user_has_scope_access(seq.scope_set_id, seq.is_global)
      AND (seq.user_id = auth.uid() OR is_admin())
    )
  );

-- ==========================================
-- ✅ VERIFICAÇÃO FINAL
-- ==========================================

DO $$
DECLARE
  v_policies_count INTEGER;
BEGIN
  -- Contar policies criadas
  SELECT COUNT(*) INTO v_policies_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename LIKE 'mod_comercial_crm_%';
  
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ CRM RLS POLICIES COM SCOPES CRIADAS!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Total de policies: %', v_policies_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Funcionalidades implementadas:';
  RAISE NOTICE '  ✅ Recursos globais visíveis para todos';
  RAISE NOTICE '  ✅ Recursos com scope visíveis apenas para empresas do scope';
  RAISE NOTICE '  ✅ SuperAdmin vê tudo';
  RAISE NOTICE '  ✅ Usuários veem recursos criados por eles';
  RAISE NOTICE '  ✅ Validação de escopo na criação';
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;

-- ==========================================
-- FIM DA MIGRATION 006 - CRM RLS COM SCOPES
-- ==========================================
-- 12 tabelas com policies atualizadas
-- ~25 policies configuradas com suporte a scopes
-- Sistema multi-tenant flexível ativo
-- ==========================================














