-- ============================================
-- SQL DE VERIFICAÇÃO: Políticas RLS Atuais
-- ============================================
-- Execute este SQL primeiro para ver o estado atual das políticas

-- 1. Ver políticas atuais em core_user_companies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as "USING clause",
  with_check as "WITH CHECK clause"
FROM pg_policies
WHERE tablename = 'core_user_companies'
ORDER BY policyname;

-- 2. Ver políticas atuais em core_profiles
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual as "USING clause",
  with_check as "WITH CHECK clause"
FROM pg_policies
WHERE tablename = 'core_profiles'
ORDER BY policyname;

-- 3. Verificar usuários e seus roles na empresa atual
SELECT 
  cp.user_id,
  cp.email,
  cp.name,
  cp.role as role_no_banco,
  cp.status,
  cuc.company_id,
  cuc.status as company_status
FROM core_profiles cp
LEFT JOIN core_user_companies cuc ON cuc.user_id = cp.user_id
WHERE cuc.company_id = 'ca5a72d0-55af-4367-bb99-255b2c43c580'
ORDER BY cp.role, cp.name;

-- 4. Verificar se RLS está ativado nas tabelas
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables
WHERE tablename IN ('core_user_companies', 'core_profiles')
ORDER BY tablename;
