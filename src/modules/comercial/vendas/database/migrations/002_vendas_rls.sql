-- ==========================================
-- VENDAS ROW LEVEL SECURITY POLICIES
-- Controle de acesso aos dados de vendas
-- Dependências: 001_vendas_schema.sql
-- Convenção: mod_comercial_vendas_*
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE mod_comercial_vendas_imported_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_vendas_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_comercial_vendas_sales_goals ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. IMPORTED_LEADS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible leads" ON mod_comercial_vendas_imported_leads;
CREATE POLICY "Users view accessible leads" ON mod_comercial_vendas_imported_leads
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR auth.uid() = assigned_to
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users create leads" ON mod_comercial_vendas_imported_leads;
CREATE POLICY "Users create leads" ON mod_comercial_vendas_imported_leads
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update leads" ON mod_comercial_vendas_imported_leads;
CREATE POLICY "Users update leads" ON mod_comercial_vendas_imported_leads
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR auth.uid() = assigned_to
    OR is_admin()
  );

DROP POLICY IF EXISTS "Users delete own leads" ON mod_comercial_vendas_imported_leads;
CREATE POLICY "Users delete own leads" ON mod_comercial_vendas_imported_leads
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 3. TAGS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view own tags" ON mod_comercial_vendas_tags;
CREATE POLICY "Users view own tags" ON mod_comercial_vendas_tags
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users create tags" ON mod_comercial_vendas_tags;
CREATE POLICY "Users create tags" ON mod_comercial_vendas_tags
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own tags" ON mod_comercial_vendas_tags;
CREATE POLICY "Users manage own tags" ON mod_comercial_vendas_tags
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- 4. SALES_GOALS POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users view goals" ON mod_comercial_vendas_sales_goals;
CREATE POLICY "Users view goals" ON mod_comercial_vendas_sales_goals
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users create goals" ON mod_comercial_vendas_sales_goals;
CREATE POLICY "Users create goals" ON mod_comercial_vendas_sales_goals
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update own goals" ON mod_comercial_vendas_sales_goals;
CREATE POLICY "Users update own goals" ON mod_comercial_vendas_sales_goals
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users delete own goals" ON mod_comercial_vendas_sales_goals;
CREATE POLICY "Users delete own goals" ON mod_comercial_vendas_sales_goals
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- ✅ FIM DAS RLS POLICIES VENDAS
-- ==========================================
-- 3 tabelas com RLS habilitado
-- ~10 políticas criadas
-- Controle baseado em propriedade e atribuição
-- ==========================================
