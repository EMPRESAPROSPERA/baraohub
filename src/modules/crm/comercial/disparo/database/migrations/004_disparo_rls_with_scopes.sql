-- ==========================================
-- DISPARO ROW LEVEL SECURITY com SCOPES
-- Substituindo policies antigas para suportar multi-tenancy flexível
-- Dependências: 001_disparo_schema.sql, 009_scope_check_functions.sql
-- Data: 2025-10-28
-- ==========================================

-- ==========================================
-- 1. LIMPAR POLICIES ANTIGAS (se existirem)
-- ==========================================

DROP POLICY IF EXISTS "Users view own campaigns" ON mod_comercial_disparo_mass_campaigns;
DROP POLICY IF EXISTS "Users create campaigns" ON mod_comercial_disparo_mass_campaigns;
DROP POLICY IF EXISTS "Users update own campaigns" ON mod_comercial_disparo_mass_campaigns;
DROP POLICY IF EXISTS "Users delete own campaigns" ON mod_comercial_disparo_mass_campaigns;

DROP POLICY IF EXISTS "Users view campaign history" ON mod_comercial_disparo_campaign_dispatches_history;
DROP POLICY IF EXISTS "Users create dispatch history" ON mod_comercial_disparo_campaign_dispatches_history;

-- ==========================================
-- 2. mod_comercial_disparo_mass_campaigns - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users create campaigns with scope" ON mod_comercial_disparo_mass_campaigns
  FOR INSERT
  WITH CHECK (validate_scope_creation(scope_set_id, is_global));

CREATE POLICY "Users update accessible campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR UPDATE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "Users delete accessible campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR DELETE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

-- ==========================================
-- 3. mod_comercial_disparo_campaign_dispatches_history - Policies com Scope (herda da campaign)
-- ==========================================

CREATE POLICY "Users view accessible dispatch history" ON mod_comercial_disparo_campaign_dispatches_history
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR is_admin()
  );

CREATE POLICY "System creates dispatch history" ON mod_comercial_disparo_campaign_dispatches_history
  FOR INSERT
  WITH CHECK (true); -- Sistema cria automaticamente

-- ==========================================
-- ✅ FIM DAS RLS POLICIES DISPARO COM SCOPES
-- ==========================================
-- 2 tabelas com policies atualizadas
-- ~6 policies configuradas com suporte a scopes
-- Campanhas podem ser globais ou por empresa/grupo
-- ==========================================

