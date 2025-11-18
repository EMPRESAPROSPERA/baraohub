-- ═══════════════════════════════════════════════════════════════════════════
-- AUDITORIA COMPLETA DO BANCO DE DADOS - BARON UNI NEXUS
-- Execute esta query após instalar todos os módulos
-- ═══════════════════════════════════════════════════════════════════════════

-- ============================================================================
-- 1. VERIFICAR FUNÇÕES COM SEARCH_PATH INCORRETO OU FALTANDO
-- ============================================================================

SELECT 
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  CASE 
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public%' THEN '✅ OK'
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public, auth%' THEN '✅ OK (com auth)'
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path%' THEN '⚠️ SEARCH_PATH INCORRETO'
    ELSE '❌ SEARCH_PATH FALTANDO'
  END AS security_status,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
  AND p.proname NOT LIKE 'pg_%'
  AND p.proname NOT LIKE 'crypt%'
  AND p.proname NOT LIKE 'gen_%'
ORDER BY 
  CASE 
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public%' THEN 1
    WHEN pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public, auth%' THEN 1
    ELSE 0
  END,
  p.proname;

-- ============================================================================
-- 2. VERIFICAR FOREIGN KEYS SEM ÍNDICES
-- ============================================================================

SELECT 
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  CASE 
    WHEN idx.indexname IS NULL THEN '❌ SEM ÍNDICE'
    ELSE '✅ OK'
  END AS index_status,
  'CREATE INDEX IF NOT EXISTS idx_' || tc.table_name || '_' || kcu.column_name || 
  ' ON ' || tc.table_name || '(' || kcu.column_name || ');' AS fix_sql
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu 
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
LEFT JOIN pg_indexes idx 
  ON idx.tablename = tc.table_name 
  AND idx.schemaname = tc.table_schema
  AND idx.indexdef LIKE '%' || kcu.column_name || '%'
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND (tc.table_name LIKE 'mod_%' OR tc.table_name LIKE 'core_%')
  AND idx.indexname IS NULL
ORDER BY tc.table_name, kcu.column_name;

-- ============================================================================
-- 3. VERIFICAR TABELAS SEM RLS HABILITADO
-- ============================================================================

SELECT 
  schemaname,
  tablename,
  CASE 
    WHEN rowsecurity THEN '✅ RLS HABILITADO'
    ELSE '❌ RLS DESABILITADO'
  END AS rls_status,
  'ALTER TABLE ' || tablename || ' ENABLE ROW LEVEL SECURITY;' AS fix_sql
FROM pg_tables
WHERE schemaname = 'public'
  AND (tablename LIKE 'mod_%' OR tablename LIKE 'core_%')
  AND tablename NOT LIKE 'pg_%'
  AND NOT rowsecurity
ORDER BY tablename;

-- ============================================================================
-- 4. VERIFICAR TABELAS COM RLS MAS SEM POLICIES
-- ============================================================================

SELECT 
  t.tablename,
  COUNT(p.policyname) AS policy_count,
  CASE 
    WHEN t.rowsecurity AND COUNT(p.policyname) = 0 THEN '❌ RLS HABILITADO MAS SEM POLICIES'
    WHEN t.rowsecurity THEN '✅ OK'
    ELSE '❌ RLS DESABILITADO'
  END AS status,
  CASE 
    WHEN t.rowsecurity AND COUNT(p.policyname) = 0 THEN 
      '-- Criar policies para ' || t.tablename || ': SELECT, INSERT, UPDATE, DELETE'
    ELSE NULL
  END AS fix_suggestion
FROM pg_tables t
LEFT JOIN pg_policies p 
  ON t.tablename = p.tablename 
  AND p.schemaname = 'public'
WHERE t.schemaname = 'public'
  AND (t.tablename LIKE 'mod_%' OR t.tablename LIKE 'core_%')
  AND t.tablename NOT LIKE 'pg_%'
GROUP BY t.tablename, t.rowsecurity
HAVING t.rowsecurity AND COUNT(p.policyname) = 0
ORDER BY t.tablename;

-- ============================================================================
-- 5. VERIFICAR CONSTRAINTS QUEBRADAS (FKs referenciando tabelas inexistentes)
-- ============================================================================

SELECT 
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS referenced_table,
  ccu.column_name AS referenced_column,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables ref_t
      WHERE ref_t.table_schema = ccu.table_schema
        AND ref_t.table_name = ccu.table_name
    ) THEN '✅ OK'
    ELSE '❌ REFERÊNCIA QUEBRADA'
  END AS status
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu 
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND (tc.table_name LIKE 'mod_%' OR tc.table_name LIKE 'core_%')
  AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables ref_t
    WHERE ref_t.table_schema = ccu.table_schema
      AND ref_t.table_name = ccu.table_name
  )
ORDER BY tc.table_name, tc.constraint_name;

-- ============================================================================
-- 6. VERIFICAR ÍNDICES DUPLICADOS OU DESNECESSÁRIOS
-- ============================================================================

SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef,
  CASE 
    WHEN indexname LIKE '%_pkey' THEN '✅ PRIMARY KEY'
    WHEN indexname LIKE 'idx_%' THEN '✅ ÍNDICE NORMAL'
    ELSE '⚠️ VERIFICAR NOMENCLATURA'
  END AS index_type
FROM pg_indexes
WHERE schemaname = 'public'
  AND (tablename LIKE 'mod_%' OR tablename LIKE 'core_%')
  AND indexname NOT LIKE 'pg_%'
ORDER BY tablename, indexname;

-- ============================================================================
-- 7. VERIFICAR TABELAS SEM COLUNAS OBRIGATÓRIAS (created_at, updated_at)
-- ============================================================================

SELECT 
  t.table_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_name = t.table_name
        AND c.column_name = 'created_at'
    ) THEN '✅'
    ELSE '❌'
  END AS has_created_at,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns c
      WHERE c.table_name = t.table_name
        AND c.column_name = 'updated_at'
    ) THEN '✅'
    ELSE '❌'
  END AS has_updated_at
FROM information_schema.tables t
WHERE t.table_schema = 'public'
  AND (t.table_name LIKE 'mod_%' OR t.table_name LIKE 'core_%')
  AND t.table_name NOT LIKE 'pg_%'
  AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name;

-- ============================================================================
-- 8. VERIFICAR TRIGGERS FALTANDO (updated_at)
-- ============================================================================

SELECT 
  t.table_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger trg
      JOIN pg_class c ON trg.tgrelid = c.oid
      JOIN pg_namespace n ON c.relnamespace = n.oid
      WHERE n.nspname = 'public'
        AND c.relname = t.table_name
        AND trg.tgname LIKE '%updated_at%'
    ) THEN '✅'
    ELSE '⚠️ VERIFICAR'
  END AS has_updated_at_trigger
FROM information_schema.tables t
WHERE t.table_schema = 'public'
  AND (t.table_name LIKE 'mod_%' OR t.table_name LIKE 'core_%')
  AND t.table_name NOT LIKE 'pg_%'
  AND t.table_type = 'BASE TABLE'
  AND EXISTS (
    SELECT 1 FROM information_schema.columns c
    WHERE c.table_name = t.table_name
      AND c.column_name = 'updated_at'
  )
ORDER BY t.table_name;

-- ============================================================================
-- 9. RESUMO GERAL
-- ============================================================================

SELECT 
  'Funções PostgreSQL' AS categoria,
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public%' 
    OR pg_get_functiondef(p.oid) LIKE '%SET search_path = "$user", public, auth%') AS corretas,
  COUNT(*) FILTER (WHERE pg_get_functiondef(p.oid) NOT LIKE '%SET search_path = "$user", public%' 
    AND pg_get_functiondef(p.oid) NOT LIKE '%SET search_path = "$user", public, auth%') AS incorretas
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
  AND p.proname NOT LIKE 'pg_%'
UNION ALL
SELECT 
  'Tabelas com RLS',
  COUNT(*),
  COUNT(*) FILTER (WHERE rowsecurity),
  COUNT(*) FILTER (WHERE NOT rowsecurity)
FROM pg_tables
WHERE schemaname = 'public'
  AND (tablename LIKE 'mod_%' OR tablename LIKE 'core_%')
UNION ALL
SELECT 
  'Foreign Keys',
  COUNT(*),
  COUNT(*) - (
    SELECT COUNT(DISTINCT tc.table_name || '.' || kcu.column_name)
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    LEFT JOIN pg_indexes idx ON idx.tablename = tc.table_name 
      AND idx.indexdef LIKE '%' || kcu.column_name || '%'
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND idx.indexname IS NULL
  ),
  (
    SELECT COUNT(DISTINCT tc.table_name || '.' || kcu.column_name)
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
    LEFT JOIN pg_indexes idx ON idx.tablename = tc.table_name 
      AND idx.indexdef LIKE '%' || kcu.column_name || '%'
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND idx.indexname IS NULL
  )
FROM information_schema.table_constraints
WHERE constraint_type = 'FOREIGN KEY'
  AND table_schema = 'public';

-- ============================================================================
-- FIM DA AUDITORIA
-- ============================================================================





