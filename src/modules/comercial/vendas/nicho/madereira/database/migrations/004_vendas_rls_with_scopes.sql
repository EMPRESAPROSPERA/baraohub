-- ==========================================
-- VENDAS ROW LEVEL SECURITY com SCOPES
-- Substituindo policies antigas para suportar multi-tenancy flexível
-- Dependências: 001_vendas_schema.sql, 009_scope_check_functions.sql
-- Data: 2025-10-28
-- ==========================================

-- ==========================================
-- 1. LIMPAR POLICIES ANTIGAS
-- ==========================================

DROP POLICY IF EXISTS "Users view accessible leads" ON mod_comercial_vendas_imported_leads;
DROP POLICY IF EXISTS "Users create leads" ON mod_comercial_vendas_imported_leads;
DROP POLICY IF EXISTS "Users update leads" ON mod_comercial_vendas_imported_leads;
DROP POLICY IF EXISTS "Users delete own leads" ON mod_comercial_vendas_imported_leads;

DROP POLICY IF EXISTS "Users view own tags" ON mod_comercial_vendas_tags;
DROP POLICY IF EXISTS "Users create tags" ON mod_comercial_vendas_tags;
DROP POLICY IF EXISTS "Users manage own tags" ON mod_comercial_vendas_tags;

DROP POLICY IF EXISTS "Users view goals" ON mod_comercial_vendas_sales_goals;
DROP POLICY IF EXISTS "Users create goals" ON mod_comercial_vendas_sales_goals;
DROP POLICY IF EXISTS "Users update own goals" ON mod_comercial_vendas_sales_goals;
DROP POLICY IF EXISTS "Users delete own goals" ON mod_comercial_vendas_sales_goals;

-- ==========================================
-- 2. IMPORTED_LEADS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible leads" ON mod_comercial_vendas_imported_leads
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR auth.uid() = assigned_to
    OR is_admin()
  );

CREATE POLICY "Users create leads with scope" ON mod_comercial_vendas_imported_leads
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users update accessible leads" ON mod_comercial_vendas_imported_leads
  FOR UPDATE
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    AND (auth.uid() = user_id OR auth.uid() = assigned_to OR is_admin())
  );

CREATE POLICY "Users delete accessible leads" ON mod_comercial_vendas_imported_leads
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 3. TAGS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible tags" ON mod_comercial_vendas_tags
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users create tags with scope" ON mod_comercial_vendas_tags
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users manage accessible tags" ON mod_comercial_vendas_tags
  FOR ALL
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  )
  WITH CHECK (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- 4. SALES_GOALS - Policies com Scope
-- ==========================================

CREATE POLICY "Users view accessible goals" ON mod_comercial_vendas_sales_goals
  FOR SELECT
  USING (
    check_user_has_scope_access(scope_set_id, is_global)
    OR auth.uid() = user_id
    OR is_admin()
  );

CREATE POLICY "Users create goals with scope" ON mod_comercial_vendas_sales_goals
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND validate_scope_creation(scope_set_id, is_global)
  );

CREATE POLICY "Users update accessible goals" ON mod_comercial_vendas_sales_goals
  FOR UPDATE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

CREATE POLICY "Users delete accessible goals" ON mod_comercial_vendas_sales_goals
  FOR DELETE
  USING (
    (check_user_has_scope_access(scope_set_id, is_global) AND auth.uid() = user_id)
    OR is_admin()
  );

-- ==========================================
-- ✅ FIM DAS RLS POLICIES VENDAS COM SCOPES
-- ==========================================
-- 3 tabelas com policies atualizadas
-- ~10 policies configuradas com suporte a scopes
-- Sistema multi-tenant flexível ativo
-- ==========================================














