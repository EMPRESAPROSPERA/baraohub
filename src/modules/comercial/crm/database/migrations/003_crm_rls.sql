-- ==========================================
-- CRM ROW LEVEL SECURITY POLICIES
-- Controle de acesso aos dados
-- Dependências: 001_crm_schema.sql, core/database/permissions-setup.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE funnel_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE dados_proposta_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_stage_mapping ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE sequence_steps ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. FUNNELS POLICIES
-- ==========================================

-- SELECT: Ver funis corporativos
DROP POLICY IF EXISTS "Users view corporate funnels" ON funnels;
CREATE POLICY "Users view corporate funnels" ON funnels
  FOR SELECT
  USING (
    type = 'corporate'
    AND is_active = true
  );

-- INSERT: Criar funis
DROP POLICY IF EXISTS "Users create own funnels" ON funnels;
CREATE POLICY "Users create own funnels" ON funnels
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Atualizar próprios funis ou funis corporativos se for admin
DROP POLICY IF EXISTS "Users update funnels" ON funnels;
CREATE POLICY "Users update funnels" ON funnels
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR is_admin()
  );

-- DELETE: Deletar próprios funis
DROP POLICY IF EXISTS "Users delete own funnels" ON funnels;
CREATE POLICY "Users delete own funnels" ON funnels
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 3. FUNNEL_STAGES POLICIES
-- ==========================================

-- SELECT: Ver stages de funis que pode acessar
DROP POLICY IF EXISTS "Users view funnel stages" ON funnel_stages;
CREATE POLICY "Users view funnel stages" ON funnel_stages
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM funnels
      WHERE funnels.id = funnel_stages.funnel_id
      AND (funnels.type = 'corporate' OR funnels.user_id = auth.uid())
    )
  );

-- INSERT/UPDATE/DELETE: Apenas donos do funil ou admins
DROP POLICY IF EXISTS "Funnel owners manage stages" ON funnel_stages;
CREATE POLICY "Funnel owners manage stages" ON funnel_stages
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM funnels
      WHERE funnels.id = funnel_stages.funnel_id
      AND (funnels.user_id = auth.uid() OR is_admin())
    )
  );

-- ==========================================
-- 4. COMPANIES POLICIES
-- ==========================================

-- SELECT: Ver próprias empresas ou empresas relacionadas a negócios
DROP POLICY IF EXISTS "Users view accessible companies" ON companies;
CREATE POLICY "Users view accessible companies" ON companies
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR is_admin()
    OR EXISTS (
      SELECT 1 FROM negocios
      WHERE negocios.company_id = companies.id
      AND (negocios.created_by = auth.uid() OR negocios.assigned_to = auth.uid())
    )
  );

-- INSERT: Criar empresas
DROP POLICY IF EXISTS "Users create companies" ON companies;
CREATE POLICY "Users create companies" ON companies
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE/DELETE: Próprias empresas
DROP POLICY IF EXISTS "Users manage own companies" ON companies;
CREATE POLICY "Users manage own companies" ON companies
  FOR ALL
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 5. NEGOCIOS POLICIES
-- ==========================================

-- SELECT: Ver negócios que criou, foi atribuído, ou todos se tem permissão
DROP POLICY IF EXISTS "Users view accessible negocios" ON negocios;
CREATE POLICY "Users view accessible negocios" ON negocios
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
    OR has_permission('can_see_all_deals')
  );

-- INSERT: Criar negócios
DROP POLICY IF EXISTS "Users create negocios" ON negocios;
CREATE POLICY "Users create negocios" ON negocios
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND has_permission('can_access_crm')
  );

-- UPDATE: Atualizar negócios que criou ou foi atribuído
DROP POLICY IF EXISTS "Users update assigned negocios" ON negocios;
CREATE POLICY "Users update assigned negocios" ON negocios
  FOR UPDATE
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

-- DELETE: Deletar próprios negócios
DROP POLICY IF EXISTS "Users delete own negocios" ON negocios;
CREATE POLICY "Users delete own negocios" ON negocios
  FOR DELETE
  USING (auth.uid() = created_by OR is_admin());

-- ==========================================
-- 6. DEALS POLICIES (Nova Arquitetura)
-- ==========================================

-- Mesmas policies que negocios
DROP POLICY IF EXISTS "Users view accessible deals" ON deals;
CREATE POLICY "Users view accessible deals" ON deals
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
    OR has_permission('can_see_all_deals')
  );

DROP POLICY IF EXISTS "Users create deals" ON deals;
CREATE POLICY "Users create deals" ON deals
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND has_permission('can_access_crm')
  );

DROP POLICY IF EXISTS "Users update assigned deals" ON deals;
CREATE POLICY "Users update assigned deals" ON deals
  FOR UPDATE
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users delete own deals" ON deals;
CREATE POLICY "Users delete own deals" ON deals
  FOR DELETE
  USING (auth.uid() = created_by OR is_admin());

-- ==========================================
-- 7. DADOS_PROPOSTA_CLIENTE POLICIES
-- ==========================================

-- Mesmas permissões do negócio relacionado
DROP POLICY IF EXISTS "Users manage proposta data" ON dados_proposta_cliente;
CREATE POLICY "Users manage proposta data" ON dados_proposta_cliente
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM negocios
      WHERE negocios.id = dados_proposta_cliente.id
      AND (
        negocios.created_by = auth.uid()
        OR negocios.assigned_to = auth.uid()
        OR is_admin()
      )
    )
  );

-- ==========================================
-- 8. ACTIVITY_LOG POLICIES
-- ==========================================

-- SELECT: Ver atividades de negócios que pode acessar
DROP POLICY IF EXISTS "Users view activity logs" ON activity_log;
CREATE POLICY "Users view activity logs" ON activity_log
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM negocios
      WHERE negocios.id = activity_log.deal_id
      AND (
        negocios.created_by = auth.uid()
        OR negocios.assigned_to = auth.uid()
        OR is_admin()
      )
    )
  );

-- INSERT: Criar atividades
DROP POLICY IF EXISTS "Users create activity logs" ON activity_log;
CREATE POLICY "Users create activity logs" ON activity_log
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- 9. TASKS POLICIES
-- ==========================================

-- Ver tarefas que criou ou foram atribuídas
DROP POLICY IF EXISTS "Users view tasks" ON tasks;
CREATE POLICY "Users view tasks" ON tasks
  FOR SELECT
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

-- Criar tarefas
DROP POLICY IF EXISTS "Users create tasks" ON tasks;
CREATE POLICY "Users create tasks" ON tasks
  FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- Atualizar tarefas atribuídas
DROP POLICY IF EXISTS "Users update assigned tasks" ON tasks;
CREATE POLICY "Users update assigned tasks" ON tasks
  FOR UPDATE
  USING (
    auth.uid() = created_by
    OR auth.uid() = assigned_to
    OR is_admin()
  );

-- ==========================================
-- 10. IMPORT_STAGE_MAPPING, SEQUENCES, etc
-- ==========================================

-- Policies simples: ver e gerenciar próprios registros
DROP POLICY IF EXISTS "Users manage own mappings" ON import_stage_mapping;
CREATE POLICY "Users manage own mappings" ON import_stage_mapping
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own sequences" ON activity_sequences;
CREATE POLICY "Users manage own sequences" ON activity_sequences
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users view sequence steps" ON sequence_steps;
CREATE POLICY "Users view sequence steps" ON sequence_steps
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM activity_sequences
      WHERE activity_sequences.id = sequence_steps.sequence_id
      AND activity_sequences.user_id = auth.uid()
    )
  );

-- ==========================================
-- FIM DAS RLS POLICIES CRM
-- ==========================================



