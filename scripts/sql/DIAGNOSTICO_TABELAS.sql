-- ============================================================================
-- DIAGNÓSTICO COMPLETO: Tabelas profiles e settings
-- ============================================================================
-- Execute este SQL completo no Supabase SQL Editor
-- Copie TODA a saída e me envie!
-- ============================================================================

-- 1. VERIFICAR SE TABELAS EXISTEM (em qualquer schema)
SELECT 
  '=== 1. TABELAS EXISTENTES ===' as diagnostico,
  table_schema,
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_name IN ('profiles', 'settings')
ORDER BY table_schema, table_name;

-- 2. VERIFICAR TODAS AS TABELAS NO SCHEMA PUBLIC
SELECT 
  '=== 2. TODAS AS TABELAS PUBLIC ===' as diagnostico,
  table_name
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- 3. VERIFICAR RLS (Row Level Security)
SELECT 
  '=== 3. STATUS DO RLS ===' as diagnostico,
  schemaname,
  tablename,
  rowsecurity as rls_enabled,
  tableowner
FROM pg_tables
WHERE tablename IN ('profiles', 'settings')
ORDER BY tablename;

-- 4. VERIFICAR POLICIES (se RLS estiver habilitado)
SELECT 
  '=== 4. POLICIES ===' as diagnostico,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename IN ('profiles', 'settings')
ORDER BY tablename, policyname;

-- 5. VERIFICAR GRANTS (permissões)
SELECT 
  '=== 5. GRANTS ===' as diagnostico,
  table_schema,
  table_name,
  grantee,
  privilege_type
FROM information_schema.role_table_grants
WHERE table_name IN ('profiles', 'settings')
  AND grantee IN ('authenticated', 'anon', 'public')
ORDER BY table_name, grantee, privilege_type;

-- 6. VERIFICAR COLUNAS DAS TABELAS
SELECT 
  '=== 6. COLUNAS (profiles) ===' as diagnostico,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
  AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 
  '=== 6. COLUNAS (settings) ===' as diagnostico,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'settings'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 7. TESTAR ACESSO DIRETO (como authenticated user)
SELECT 
  '=== 7. TESTE DE ACESSO (profiles) ===' as diagnostico,
  COUNT(*) as total_registros
FROM profiles;

SELECT 
  '=== 7. TESTE DE ACESSO (settings) ===' as diagnostico,
  COUNT(*) as total_registros
FROM settings;

-- 8. VERIFICAR SE TABELAS ESTÃO EM OUTRO SCHEMA (auth, storage, etc)
SELECT 
  '=== 8. PROCURAR EM TODOS OS SCHEMAS ===' as diagnostico,
  table_schema,
  table_name
FROM information_schema.tables 
WHERE table_name LIKE '%profile%'
   OR table_name LIKE '%setting%'
ORDER BY table_schema, table_name;

-- ============================================================================
-- FIM DO DIAGNÓSTICO
-- ============================================================================
-- 
-- COPIE TODA A SAÍDA E ME ENVIE!
-- 
-- Especialmente me envie:
-- - Resultado da seção 1 (TABELAS EXISTENTES)
-- - Resultado da seção 2 (TODAS AS TABELAS PUBLIC)
-- - Resultado da seção 8 (PROCURAR EM TODOS OS SCHEMAS)
-- ============================================================================

