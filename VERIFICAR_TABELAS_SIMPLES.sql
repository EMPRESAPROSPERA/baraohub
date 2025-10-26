-- ============================================================================
-- VERIFICAÇÃO SIMPLES: Existem as tabelas?
-- ============================================================================
-- Execute no Supabase SQL Editor e me envie o resultado!
-- ============================================================================

-- 1. Procurar profiles e settings em TODOS os schemas
SELECT 
  table_schema as "Schema",
  table_name as "Tabela",
  table_type as "Tipo"
FROM information_schema.tables 
WHERE table_name IN ('profiles', 'settings')
ORDER BY table_schema, table_name;

-- 2. Se aparecer resultado acima, execute isto para ver detalhes:
SELECT 
  schemaname as "Schema",
  tablename as "Tabela",
  tableowner as "Dono",
  rowsecurity as "RLS Habilitado"
FROM pg_tables
WHERE tablename IN ('profiles', 'settings');

-- 3. Testar SELECT direto
SELECT COUNT(*) as "Total Profiles" FROM profiles;
SELECT COUNT(*) as "Total Settings" FROM settings;

-- 4. Ver grants para authenticated
SELECT 
  table_name as "Tabela",
  privilege_type as "Permissão"
FROM information_schema.role_table_grants
WHERE table_name IN ('profiles', 'settings')
  AND grantee = 'authenticated'
ORDER BY table_name, privilege_type;

