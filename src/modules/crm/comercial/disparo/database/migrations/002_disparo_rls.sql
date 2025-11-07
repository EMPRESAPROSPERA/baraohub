-- ==========================================
-- DISPARO ROW LEVEL SECURITY POLICIES
-- Controle de acesso às campanhas
-- Dependências: 001_disparo_schema.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_disparo_mass_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_disparo_campaign_dispatches_history ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. mod_comercial_disparo_mass_campaigns POLICIES
-- ==========================================

-- SELECT: Ver próprias campanhas ou todas se admin
DROP POLICY IF EXISTS "Users view campaigns" ON mod_comercial_disparo_mass_campaigns;
CREATE POLICY "Users view campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

-- INSERT: Criar campanhas
DROP POLICY IF EXISTS "Users create campaigns" ON mod_comercial_disparo_mass_campaigns;
CREATE POLICY "Users create campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Atualizar próprias campanhas
DROP POLICY IF EXISTS "Users update own campaigns" ON mod_comercial_disparo_mass_campaigns;
CREATE POLICY "Users update own campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

-- DELETE: Deletar próprias campanhas
DROP POLICY IF EXISTS "Users delete own campaigns" ON mod_comercial_disparo_mass_campaigns;
CREATE POLICY "Users delete own campaigns" ON mod_comercial_disparo_mass_campaigns
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 3. mod_comercial_disparo_campaign_dispatches_history POLICIES
-- ==========================================

-- SELECT: Ver próprio histórico ou todos se admin
DROP POLICY IF EXISTS "Users view dispatch history" ON mod_comercial_disparo_campaign_dispatches_history;
CREATE POLICY "Users view dispatch history" ON mod_comercial_disparo_campaign_dispatches_history
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

-- INSERT: Criar registros de histórico
DROP POLICY IF EXISTS "Users create dispatch history" ON mod_comercial_disparo_campaign_dispatches_history;
CREATE POLICY "Users create dispatch history" ON mod_comercial_disparo_campaign_dispatches_history
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Sistema pode atualizar status
DROP POLICY IF EXISTS "System updates dispatch status" ON mod_comercial_disparo_campaign_dispatches_history;
CREATE POLICY "System updates dispatch status" ON mod_comercial_disparo_campaign_dispatches_history
  FOR UPDATE
  USING (true); -- Permitir updates do sistema (webhooks)

-- ==========================================
-- FIM DAS RLS POLICIES DISPARO
-- ==========================================



