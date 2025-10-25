-- ==========================================
-- VENDAS ROW LEVEL SECURITY POLICIES
-- Controle de acesso aos dados de vendas
-- Dependências: 001_vendas_schema.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE imported_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_goals ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. IMPORTED_LEADS POLICIES
-- ==========================================

-- SELECT: Ver próprios leads ou leads atribuídos a si
DROP POLICY IF EXISTS "Users view accessible leads" ON imported_leads;
CREATE POLICY "Users view accessible leads" ON imported_leads
  FOR SELECT
  USING (
    auth.uid() = user_id
    OR auth.uid() = assigned_to
    OR is_admin()
  );

-- INSERT: Criar leads
DROP POLICY IF EXISTS "Users create leads" ON imported_leads;
CREATE POLICY "Users create leads" ON imported_leads
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Atualizar próprios leads ou atribuídos
DROP POLICY IF EXISTS "Users update leads" ON imported_leads;
CREATE POLICY "Users update leads" ON imported_leads
  FOR UPDATE
  USING (
    auth.uid() = user_id
    OR auth.uid() = assigned_to
    OR is_admin()
  );

-- DELETE: Deletar próprios leads
DROP POLICY IF EXISTS "Users delete own leads" ON imported_leads;
CREATE POLICY "Users delete own leads" ON imported_leads
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- 3. TAGS POLICIES
-- ==========================================

-- SELECT: Ver próprias tags
DROP POLICY IF EXISTS "Users view own tags" ON tags;
CREATE POLICY "Users view own tags" ON tags
  FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: Criar tags
DROP POLICY IF EXISTS "Users create tags" ON tags;
CREATE POLICY "Users create tags" ON tags
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE/DELETE: Gerenciar próprias tags
DROP POLICY IF EXISTS "Users manage own tags" ON tags;
CREATE POLICY "Users manage own tags" ON tags
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- 4. SALES_GOALS POLICIES
-- ==========================================

-- SELECT: Ver próprias metas ou todas se for admin
DROP POLICY IF EXISTS "Users view goals" ON sales_goals;
CREATE POLICY "Users view goals" ON sales_goals
  FOR SELECT
  USING (auth.uid() = user_id OR is_admin());

-- INSERT: Criar metas
DROP POLICY IF EXISTS "Users create goals" ON sales_goals;
CREATE POLICY "Users create goals" ON sales_goals
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: Atualizar próprias metas
DROP POLICY IF EXISTS "Users update own goals" ON sales_goals;
CREATE POLICY "Users update own goals" ON sales_goals
  FOR UPDATE
  USING (auth.uid() = user_id OR is_admin());

-- DELETE: Deletar próprias metas
DROP POLICY IF EXISTS "Users delete own goals" ON sales_goals;
CREATE POLICY "Users delete own goals" ON sales_goals
  FOR DELETE
  USING (auth.uid() = user_id OR is_admin());

-- ==========================================
-- FIM DAS RLS POLICIES VENDAS
-- ==========================================



