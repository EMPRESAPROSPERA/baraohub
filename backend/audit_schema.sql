-- BROWNFIELD SCHEMA AUDIT QUERY
-- Executar com psql contra Supabase database

-- 1. SCHEMA INVENTORY
SELECT
  schemaname,
  COUNT(*) as table_count
FROM information_schema.tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema', 'pg_toast')
GROUP BY schemaname
ORDER BY schemaname;

-- 2. TABLE INVENTORY WITH TENANT AWARENESS
SELECT
  t.table_schema,
  t.table_name,
  COALESCE(c.column_count, 0) as column_count,
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = t.table_schema AND table_name = t.table_name AND column_name = 'hub_company_id') THEN '✅ Multi-tenant'
    ELSE '❌ Not tenant-aware'
  END as tenant_awareness,
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = t.table_schema AND table_name = t.table_name AND column_name = 'created_at') THEN '✅ Has'
    ELSE '❌ Missing'
  END as created_at,
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = t.table_schema AND table_name = t.table_name AND column_name = 'updated_at') THEN '✅ Has'
    ELSE '❌ Missing'
  END as updated_at
FROM information_schema.tables t
LEFT JOIN (
  SELECT table_schema, table_name, COUNT(*) as column_count
  FROM information_schema.columns
  GROUP BY table_schema, table_name
) c ON t.table_schema = c.table_schema AND t.table_name = c.table_name
WHERE t.table_schema NOT IN ('pg_catalog', 'information_schema', 'pg_toast', 'extensions', 'supabase_migrations', 'vault', 'pgtap')
ORDER BY t.table_schema, t.table_name;

-- 3. RLS POLICIES AUDIT (CRITICAL)
SELECT
  schemaname,
  tablename,
  policyname,
  CASE
    WHEN qual LIKE '%USING (true)%' OR qual LIKE '%WITH CHECK (true)%' THEN '🔴 UNSAFE - ALLOWS ALL'
    WHEN qual IS NULL THEN '⚠️ NO QUAL'
    ELSE '✅ Restricted'
  END as policy_status,
  qual as policy_definition,
  cmd as policy_command
FROM pg_policies
WHERE schemaname NOT IN ('pg_catalog', 'information_schema', 'extensions', 'vault')
ORDER BY schemaname, tablename, policyname;

-- 4. MISSING INDEXES ON FOREIGN KEYS
SELECT
  t.table_schema,
  t.table_name,
  kcu.column_name,
  CASE
    WHEN i.indexname IS NOT NULL THEN '✅ Has Index'
    ELSE '❌ MISSING INDEX'
  END as index_status
FROM information_schema.key_column_usage kcu
JOIN information_schema.table_constraints tc
  ON kcu.constraint_name = tc.constraint_name
  AND kcu.table_schema = tc.table_schema
JOIN information_schema.tables t
  ON t.table_schema = kcu.table_schema
  AND t.table_name = kcu.table_name
LEFT JOIN pg_indexes i
  ON i.schemaname = t.table_schema
  AND i.tablename = t.table_name
  AND i.indexdef LIKE '%' || kcu.column_name || '%'
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND t.table_schema NOT IN ('pg_catalog', 'information_schema', 'extensions', 'vault')
ORDER BY t.table_schema, t.table_name;

-- 5. TABLE SIZES
SELECT
  schemaname,
  tablename,
  ROUND(pg_total_relation_size(schemaname||'.'||tablename) / 1024.0 / 1024.0, 2) as size_mb,
  (SELECT count(*) FROM information_schema.constraint_column_usage ccu WHERE ccu.table_schema = t.table_schema AND ccu.table_name = t.tablename) as foreign_keys
FROM pg_tables t
WHERE t.schemaname NOT IN ('pg_catalog', 'information_schema', 'extensions', 'vault', 'supabase_migrations', 'pgtap')
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- 6. QUERIES WITHOUT INDEXES (POTENTIAL N+1)
SELECT
  schemaname,
  tablename,
  attname as column_name,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM pg_indexes
      WHERE pg_indexes.schemaname = t.schemaname
      AND pg_indexes.tablename = t.tablename
      AND pg_indexes.indexdef LIKE '%' || a.attname || '%'
    ) THEN '✅ Indexed'
    ELSE '⚠️ No Index (may be slow)'
  END as index_status
FROM pg_tables t
JOIN pg_attribute a ON a.attrelid = (t.schemaname||'.'||t.tablename)::regclass
WHERE t.schemaname NOT IN ('pg_catalog', 'information_schema', 'extensions', 'vault')
  AND a.attname IN ('hub_company_id', 'id', 'created_at', 'user_id', 'company_id')
ORDER BY t.schemaname, t.tablename, a.attname;
