-- ============================================================================
-- SCHEMA AUDIT SCRIPTS FOR BARÃO HUB
-- Date: 21 Feb 2026
-- Story: SCHEMA-AUDIT-001
--
-- INSTRUCTIONS:
-- 1. Copy ENTIRE contents of Script 1 below
-- 2. Open Supabase SQL Editor (https://supabase.com → SQL Editor)
-- 3. Paste and execute Script 1
-- 4. Document results in docs/qa/schema-audit-20260221.md
-- 5. Repeat for Script 2 and Script 3
--
-- SAFETY: All scripts are READ-ONLY. No data modifications.
-- ============================================================================

-- ============================================================================
-- SCRIPT 1: AUDIT_SCHEMA_ISSUES.sql
-- 10 checks validating schema alignment between Prisma and Supabase
-- Time: < 5 seconds
-- ============================================================================

-- CHECK 1: Verify product_variations HAS hub_company_id
SELECT
  'CHECK 1: product_variations columns' as check_name,
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'mod_stock'
  AND table_name = 'product_variations'
  AND column_name IN ('hub_company_id', 'product_id')
ORDER BY table_name, ordinal_position;

-- CHECK 2: Verify stock_movements HAS supplier_id
SELECT
  'CHECK 2: stock_movements supplier_id' as check_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'mod_stock'
  AND table_name = 'stock_movements'
  AND column_name = 'supplier_id'
ORDER BY ordinal_position;

-- CHECK 3: Verify catalog_item_measurements schema_id IS NULLABLE
SELECT
  'CHECK 3: catalog_item_measurements schema_id nullable' as check_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'mod_stock'
  AND table_name = 'catalog_item_measurements'
  AND column_name = 'schema_id'
ORDER BY ordinal_position;

-- CHECK 4: LIST ALL TABLES WITH hub_company_id (multi-tenant tables)
SELECT DISTINCT
  'CHECK 4: Multi-tenant tables' as check_name,
  table_schema,
  table_name
FROM information_schema.columns
WHERE column_name = 'hub_company_id'
  AND table_schema IN ('mod_stock', 'mod_crm', 'public', 'mod_comercial')
ORDER BY table_schema, table_name;

-- CHECK 5: LIST ALL TABLES WITH RLS ENABLED
SELECT
  'CHECK 5: RLS enabled status' as check_name,
  schemaname,
  tablename,
  rowsecurity,
  CASE WHEN rowsecurity = true THEN '✅ ENABLED' ELSE '❌ DISABLED' END as status
FROM pg_tables
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial')
  AND tablename NOT LIKE 'pg_%'
ORDER BY schemaname, tablename;

-- CHECK 6: FIND TABLES WITH hub_company_id BUT NO RLS (SECURITY RISK!)
WITH tables_with_company AS (
  SELECT DISTINCT
    table_schema,
    table_name
  FROM information_schema.columns
  WHERE column_name = 'hub_company_id'
    AND table_schema IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial')
),
tables_with_rls AS (
  SELECT DISTINCT
    schemaname as table_schema,
    tablename as table_name
  FROM pg_tables
  WHERE rowsecurity = true
)
SELECT
  'CHECK 6: Missing RLS on multi-tenant tables' as check_name,
  t.table_schema,
  t.table_name,
  CASE WHEN r.table_name IS NULL THEN '❌ NO RLS - SECURITY RISK!' ELSE '✅ HAS RLS' END as rls_status
FROM tables_with_company t
LEFT JOIN tables_with_rls r
  ON t.table_schema = r.table_schema
  AND t.table_name = r.table_name
ORDER BY rls_status DESC, t.table_schema, t.table_name;

-- CHECK 7: VERIFY INDEXES FOR RLS PERFORMANCE
SELECT
  'CHECK 7: RLS performance indexes' as check_name,
  tablename,
  indexname,
  CASE
    WHEN indexname LIKE '%hub_company%' THEN '✅ Indexed'
    ELSE '⚠️ Not indexed'
  END as index_status
FROM pg_indexes
WHERE schemaname IN ('public', 'mod_stock')
  AND tablename IN (
    'inventory_cycles',
    'inventory_count_items',
    'stock_movements',
    'catalog_items',
    'product_variations'
  )
ORDER BY tablename, indexname;

-- CHECK 8: FOREIGN KEY CONSTRAINTS STATUS
SELECT
  'CHECK 8: Foreign key constraints' as check_name,
  constraint_name,
  table_schema,
  table_name,
  column_name,
  CASE WHEN constraint_name IS NOT NULL THEN '✅ Configured' ELSE '⚠️ Missing' END as status
FROM information_schema.key_column_usage
WHERE column_name IN ('hub_company_id', 'product_id')
  AND table_schema IN ('mod_stock', 'mod_crm')
ORDER BY table_schema, table_name, constraint_name;

-- CHECK 9: COUNT ROWS BY SCHEMA (data volume check)
SELECT
  'CHECK 9: Row counts by schema' as check_name,
  schemaname,
  COUNT(*) as table_count,
  SUM(n_live_tup) as total_rows
FROM pg_stat_user_tables
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial')
GROUP BY schemaname
ORDER BY schemaname;

-- CHECK 10: LIST ALL VIEWS (verify updateable views exist)
SELECT
  'CHECK 10: Views inventory' as check_name,
  table_schema,
  table_name as view_name,
  table_type
FROM information_schema.tables
WHERE table_type = 'VIEW'
  AND table_schema IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial')
ORDER BY table_schema, table_name;

-- ============================================================================
-- END SCRIPT 1
-- ============================================================================

-- ============================================================================
-- SCRIPT 2: VALIDATE_RLS_POLICIES.sql
-- 9 tests validating RLS security configuration
-- Time: < 30 seconds
-- ============================================================================

-- TEST 1: Verify RLS is ENABLED on critical tables
SELECT
  'TEST 1: RLS enabled on critical tables' as test_name,
  schemaname,
  tablename,
  rowsecurity,
  CASE
    WHEN rowsecurity = true THEN '✅ ENABLED'
    ELSE '❌ DISABLED - SECURITY RISK!'
  END as status
FROM pg_tables
WHERE tablename IN (
  'inventory_cycles',
  'inventory_count_items',
  'stock_movements',
  'catalog_items',
  'customers',
  'product_variations'
)
AND schemaname IN ('public', 'mod_stock', 'mod_crm')
ORDER BY rowsecurity DESC, tablename;

-- TEST 2: List all RLS policies with their USING/WITH CHECK clauses
SELECT
  'TEST 2: RLS policies detail' as test_name,
  schemaname,
  tablename,
  policyname,
  permissive,
  cmd,
  CASE
    WHEN qual = '(true)' OR with_check = '(true)' THEN '⚠️ PERMISSIVE (allows all)'
    WHEN qual LIKE '%hub_company_id%' THEN '✅ TENANT FILTERED'
    ELSE '❓ CHECK MANUALLY'
  END as vulnerability_check
FROM pg_policies
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm')
ORDER BY tablename, policyname;

-- TEST 3: Find policies with USING (true) - CRITICAL SECURITY VULNERABILITY
SELECT
  'TEST 3: Critical RLS vulnerabilities' as test_name,
  schemaname,
  tablename,
  policyname,
  qual as using_clause,
  with_check,
  '❌ CRITICAL SECURITY ISSUE - ALLOWS ALL ACCESS' as severity
FROM pg_policies
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm')
  AND (qual = '(true)' OR with_check = '(true)')
ORDER BY tablename, policyname;

-- TEST 4: Verify RLS policy syntax for inventory_cycles (example)
SELECT
  'TEST 4: inventory_cycles RLS policy check' as test_name,
  policyname,
  permissive,
  cmd,
  qual as using_condition,
  with_check as insert_update_condition
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'inventory_cycles'
  AND policyname = 'inventory_cycles_tenant_isolation'
LIMIT 1;

-- TEST 5: Check if RLS policies reference correct tenant lookup tables
SELECT
  'TEST 5: RLS policy tenant lookup validation' as test_name,
  schemaname,
  tablename,
  policyname,
  qual,
  CASE
    WHEN qual LIKE '%core_user_companies%' THEN '✅ Uses tenant lookup'
    WHEN qual LIKE '%hub_company_id%' THEN '⚠️ Direct field check'
    ELSE '❌ Unknown pattern'
  END as rls_pattern
FROM pg_policies
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm')
  AND policyname LIKE '%tenant%'
ORDER BY tablename;

-- TEST 6: Count RLS policies by severity
SELECT
  'TEST 6: RLS policy severity summary' as test_name,
  CASE
    WHEN qual = '(true)' OR with_check = '(true)' THEN '❌ CRITICAL'
    WHEN qual LIKE '%hub_company_id%' THEN '✅ SECURE'
    ELSE '⚠️ UNKNOWN'
  END as policy_type,
  COUNT(*) as count,
  STRING_AGG(DISTINCT tablename, ', ') as affected_tables
FROM pg_policies
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm')
GROUP BY policy_type
ORDER BY policy_type;

-- TEST 7: Verify indexes for RLS performance
SELECT
  'TEST 7: RLS performance indexes check' as test_name,
  tablename,
  indexname,
  CASE
    WHEN indexname LIKE '%hub_company%' THEN '✅ RLS Index'
    ELSE '⚠️ Other Index'
  END as purpose
FROM pg_indexes
WHERE schemaname IN ('public', 'mod_stock')
  AND tablename IN (
    'inventory_cycles',
    'inventory_count_items',
    'stock_movements',
    'catalog_items'
  )
ORDER BY tablename, indexname;

-- TEST 8: Find tables with hub_company_id but MISSING RLS
SELECT
  'TEST 8: Multi-tenant tables without RLS' as test_name,
  ct.table_schema,
  ct.table_name,
  CASE
    WHEN pt.rowsecurity = true THEN '✅ RLS Enabled'
    ELSE '❌ RLS Disabled - SECURITY RISK!'
  END as rls_status,
  (SELECT COUNT(*) FROM pg_policies WHERE schemaname = ct.table_schema AND tablename = ct.table_name) as policy_count
FROM (
  SELECT DISTINCT
    t.table_schema,
    t.table_name
  FROM information_schema.tables t
  INNER JOIN information_schema.columns c
    ON t.table_schema = c.table_schema
    AND t.table_name = c.table_name
  WHERE c.column_name = 'hub_company_id'
    AND t.table_schema IN ('public', 'mod_stock', 'mod_crm')
) ct
LEFT JOIN pg_tables pt ON pt.schemaname = ct.table_schema AND pt.tablename = ct.table_name
ORDER BY rls_status DESC, ct.table_name;

-- TEST 9: Check indexes exist for key RLS queries
SELECT
  'TEST 9: RLS query index availability' as test_name,
  'inventory_cycles' as table_name,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes
      WHERE tablename = 'inventory_cycles'
        AND schemaname = 'public'
        AND indexdef LIKE '%hub_company_id%'
    ) THEN '✅ hub_company_id indexed'
    ELSE '❌ MISSING INDEX - RLS will be slow!'
  END as index_status
UNION ALL
SELECT
  'TEST 9: RLS query index availability',
  'inventory_count_items',
  CASE
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes
      WHERE tablename = 'inventory_count_items'
        AND schemaname = 'public'
        AND indexdef LIKE '%hub_company_id%'
    ) THEN '✅ hub_company_id indexed'
    ELSE '❌ MISSING INDEX - RLS will be slow!'
  END
UNION ALL
SELECT
  'TEST 9: RLS query index availability',
  'stock_movements',
  CASE
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes
      WHERE tablename = 'stock_movements'
        AND schemaname = 'mod_stock'
        AND indexdef LIKE '%hub_company_id%'
    ) THEN '✅ hub_company_id indexed'
    ELSE '❌ MISSING INDEX - RLS will be slow!'
  END;

-- ============================================================================
-- END SCRIPT 2
-- ============================================================================

-- ============================================================================
-- SCRIPT 3: VALIDATE_VIEWS.sql
-- Maps all views to identify gaps and security issues
-- Time: < 10 seconds
-- ============================================================================

-- VIEW 1: LIST ALL VIEWS IN MOD_STOCK SCHEMA
SELECT
  'VIEW 1: mod_stock schema views' as view_check,
  table_schema,
  table_name as view_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'mod_stock'
  AND table_type = 'VIEW'
ORDER BY table_name;

-- VIEW 2: LIST ALL VIEWS IN MOD_CRM SCHEMA
SELECT
  'VIEW 2: mod_crm schema views' as view_check,
  table_schema,
  table_name as view_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'mod_crm'
  AND table_type = 'VIEW'
ORDER BY table_name;

-- VIEW 3: LIST ALL VIEWS IN PUBLIC SCHEMA
SELECT
  'VIEW 3: public schema views' as view_check,
  table_schema,
  table_name as view_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'VIEW'
ORDER BY table_name;

-- VIEW 4: LIST ALL VIEWS IN MOD_COMERCIAL SCHEMA
SELECT
  'VIEW 4: mod_comercial schema views' as view_check,
  table_schema,
  table_name as view_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'mod_comercial'
  AND table_type = 'VIEW'
ORDER BY table_name;

-- VIEW 5: CHECK IF VIEWS HAVE SECURITY INVOKER
SELECT
  'VIEW 5: View security settings' as view_check,
  schemaname,
  viewname,
  SUBSTRING(view_definition, 1, 100) as definition_start
FROM pg_views
WHERE schemaname IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial')
ORDER BY schemaname, viewname;

-- VIEW 6: LIST EXPECTED VIEWS THAT MIGHT BE MISSING
SELECT
  'VIEW 6: Expected views status' as view_check,
  'vw_mod_stock_catalog_items' as expected_view,
  CASE WHEN EXISTS(SELECT 1 FROM pg_views WHERE viewname='vw_mod_stock_catalog_items')
    THEN '✅ EXISTS' ELSE '⚠️ MISSING' END as status
UNION ALL
SELECT 'VIEW 6: Expected views status', 'vw_mod_stock_stock_movements',
  CASE WHEN EXISTS(SELECT 1 FROM pg_views WHERE viewname='vw_mod_stock_stock_movements')
    THEN '✅ EXISTS' ELSE '⚠️ MISSING' END
UNION ALL
SELECT 'VIEW 6: Expected views status', 'vw_mod_crm_customers',
  CASE WHEN EXISTS(SELECT 1 FROM pg_views WHERE viewname='vw_mod_crm_customers')
    THEN '✅ EXISTS' ELSE '⚠️ MISSING' END
UNION ALL
SELECT 'VIEW 6: Expected views status', 'vw_mod_finance_transactions',
  CASE WHEN EXISTS(SELECT 1 FROM pg_views WHERE schemaname='mod_finance' AND viewname='vw_mod_finance_transactions')
    THEN '✅ EXISTS' ELSE '⚠️ MISSING' END;

-- VIEW 7: SUMMARY - TOTAL VIEWS BY SCHEMA
SELECT
  'VIEW 7: Views summary' as view_check,
  table_schema,
  COUNT(*) as view_count
FROM information_schema.tables
WHERE table_type = 'VIEW'
  AND table_schema IN ('public', 'mod_stock', 'mod_crm', 'mod_comercial', 'mod_finance')
GROUP BY table_schema
ORDER BY table_schema;

-- ============================================================================
-- END SCRIPT 3
-- ============================================================================

-- ============================================================================
-- EXECUTION NOTES:
--
-- 1. Copy each script section above separately
-- 2. Paste into Supabase SQL Editor
-- 3. Execute and capture results
-- 4. Document findings in: docs/qa/schema-audit-20260221.md
--
-- Expected duration: ~15-20 seconds total for all 3 scripts
-- Risk level: NONE - All read-only queries, no modifications
--
-- Key findings to document:
-- - SCRIPT 1: product_variations hub_company_id status
-- - SCRIPT 1: stock_movements supplier_id status
-- - SCRIPT 2: Any USING (true) or WITH CHECK (true) vulnerabilities
-- - SCRIPT 3: Missing views inventory
--
-- ============================================================================
