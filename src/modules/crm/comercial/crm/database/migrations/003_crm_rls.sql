-- ==========================================
-- CRM ROW LEVEL SECURITY POLICIES
-- Controle de acesso aos dados
-- Dependências: 001_crm_schema.sql, core permissions
-- Convenção: mod_comercial_crm_*
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_crm_funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_funnel_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_dados_proposta_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_scheduled_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_import_stage_mapping ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_activity_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_crm_sequence_steps ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. FUNNELS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view corporate funnels" ON mod_comercial_crm_funnels;
CREATE POLICY "Users view corporate funnels" ON mod_comercial_crm_funnels
  FOR SELECT
  USING (
    type = 'corporate'
    AND is_active = true
  );

DROP POLICY IF EXISTS "Users create own funnels" ON mod_comercial_crm_funnels;
CREATE POLICY "Users create own funnels" ON mod_comercial_crm_funnels
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update funnels" ON mod_comercial_crm_funnels;
CREATE POLICY "Users update funnels" ON mod_comercial_crm_funnels
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users delete own funnels" ON mod_comercial_crm_funnels;
CREATE POLICY "Users delete own funnels" ON mod_comercial_crm_funnels
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 3. FUNNEL_STAGES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view funnel stages" ON mod_comercial_crm_funnel_stages;
CREATE POLICY "Users view funnel stages" ON mod_comercial_crm_funnel_stages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_crm_funnels
      WHERE mod_comercial_crm_funnels.id = mod_comercial_crm_funnel_stages.funnel_id
      AND (mod_comercial_crm_funnels.type = 'corporate' OR mod_comercial_crm_funnels.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Funnel owners manage stages" ON mod_comercial_crm_funnel_stages;
CREATE POLICY "Funnel owners manage stages" ON mod_comercial_crm_funnel_stages
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_crm_funnels
      WHERE mod_comercial_crm_funnels.id = mod_comercial_crm_funnel_stages.funnel_id
      AND (mod_comercial_crm_funnels.user_id = auth.uid() OR is_admin())
    )
  );

-- ==========================================
-- 4. COMPANIES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible companies" ON mod_comercial_crm_companies;
CREATE POLICY "Users view accessible companies" ON mod_comercial_crm_companies
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM mod_comercial_crm_negocios
      WHERE mod_comercial_crm_negocios.company_id = mod_comercial_crm_companies.id
      AND (mod_comercial_crm_negocios.created_by = auth.uid() OR mod_comercial_crm_negocios.assigned_to = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users create companies" ON mod_comercial_crm_companies;
CREATE POLICY "Users create companies" ON mod_comercial_crm_companies
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own companies" ON mod_comercial_crm_companies;
CREATE POLICY "Users manage own companies" ON mod_comercial_crm_companies
  FOR ALL
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 5. NEGOCIOS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible negocios" ON mod_comercial_crm_negocios;
CREATE POLICY "Users view accessible negocios" ON mod_comercial_crm_negocios
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
    OR has_permission('can_see_all_deals')
  );

DROP POLICY IF EXISTS "Users create negocios" ON mod_comercial_crm_negocios;
CREATE POLICY "Users create negocios" ON mod_comercial_crm_negocios
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND has_permission('can_access_crm')
  );

DROP POLICY IF EXISTS "Users update assigned negocios" ON mod_comercial_crm_negocios;
CREATE POLICY "Users update assigned negocios" ON mod_comercial_crm_negocios
  FOR UPDATE
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users delete negocios" ON mod_comercial_crm_negocios;
CREATE POLICY "Users delete negocios" ON mod_comercial_crm_negocios
  FOR DELETE
  USING (auth.uid() = created_by OR is_admin());

-- ==========================================
-- 6. DEALS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible deals" ON mod_comercial_crm_deals;
CREATE POLICY "Users view accessible deals" ON mod_comercial_crm_deals
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
    OR has_permission('can_see_all_deals')
  );

DROP POLICY IF EXISTS "Users create deals" ON mod_comercial_crm_deals;
CREATE POLICY "Users create deals" ON mod_comercial_crm_deals
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users update assigned deals" ON mod_comercial_crm_deals;
CREATE POLICY "Users update assigned deals" ON mod_comercial_crm_deals
  FOR UPDATE
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users delete deals" ON mod_comercial_crm_deals;
CREATE POLICY "Users delete deals" ON mod_comercial_crm_deals
  FOR DELETE
  USING (auth.uid() = created_by OR is_admin());

-- ==========================================
-- 7. DADOS_PROPOSTA_CLIENTE POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own proposta dados" ON mod_comercial_crm_dados_proposta_cliente;
CREATE POLICY "Users view own proposta dados" ON mod_comercial_crm_dados_proposta_cliente
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM mod_comercial_crm_negocios
      WHERE mod_comercial_crm_negocios.id = mod_comercial_crm_dados_proposta_cliente.id
      AND (mod_comercial_crm_negocios.created_by = auth.uid() OR mod_comercial_crm_negocios.assigned_to = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users manage own proposta dados" ON mod_comercial_crm_dados_proposta_cliente;
CREATE POLICY "Users manage own proposta dados" ON mod_comercial_crm_dados_proposta_cliente
  FOR ALL
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 8. ACTIVITY_LOG POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view related activity logs" ON mod_comercial_crm_activity_log;
CREATE POLICY "Users view related activity logs" ON mod_comercial_crm_activity_log
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM mod_comercial_crm_negocios
      WHERE mod_comercial_crm_negocios.id = mod_comercial_crm_activity_log.deal_id
      AND (mod_comercial_crm_negocios.created_by = auth.uid() OR mod_comercial_crm_negocios.assigned_to = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users create activity logs" ON mod_comercial_crm_activity_log;
CREATE POLICY "Users create activity logs" ON mod_comercial_crm_activity_log
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- 9. TASKS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible tasks" ON mod_comercial_crm_tasks;
CREATE POLICY "Users view accessible tasks" ON mod_comercial_crm_tasks
  FOR SELECT
  USING (
    auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users manage assigned tasks" ON mod_comercial_crm_tasks;
CREATE POLICY "Users manage assigned tasks" ON mod_comercial_crm_tasks
  FOR ALL
  USING (
    auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

-- ==========================================
-- 10. SCHEDULED_CONTACTS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible contacts" ON mod_comercial_crm_scheduled_contacts;
CREATE POLICY "Users view accessible contacts" ON mod_comercial_crm_scheduled_contacts
  FOR SELECT
  USING (
    auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users manage assigned contacts" ON mod_comercial_crm_scheduled_contacts;
CREATE POLICY "Users manage assigned contacts" ON mod_comercial_crm_scheduled_contacts
  FOR ALL
  USING (
    auth.uid() = assigned_to
    OR auth.uid() = created_by
    OR is_admin()
  );

-- ==========================================
-- 11. IMPORT_STAGE_MAPPING POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users manage own mappings" ON mod_comercial_crm_import_stage_mapping;
CREATE POLICY "Users manage own mappings" ON mod_comercial_crm_import_stage_mapping
  FOR ALL
  USING (auth.uid() = user_id);

-- ==========================================
-- 12. ACTIVITY_SEQUENCES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users manage own sequences" ON mod_comercial_crm_activity_sequences;
CREATE POLICY "Users manage own sequences" ON mod_comercial_crm_activity_sequences
  FOR ALL
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 13. SEQUENCE_STEPS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users manage sequence steps" ON mod_comercial_crm_sequence_steps;
CREATE POLICY "Users manage sequence steps" ON mod_comercial_crm_sequence_steps
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM mod_comercial_crm_activity_sequences
      WHERE mod_comercial_crm_activity_sequences.id = mod_comercial_crm_sequence_steps.sequence_id
      AND (mod_comercial_crm_activity_sequences.user_id = auth.uid() OR is_admin())
    )
  );

-- ==========================================
-- ✅ FIM DAS RLS POLICIES CRM
-- ==========================================
-- 12 tabelas com RLS habilitado
-- ~30 políticas criadas
-- Controle baseado em propriedade, atribuição e permissões
-- ==========================================
