-- ============================================================================
-- DIAGNÓSTICO DE ROLES - VERSÃO CORRIGIDA
-- ============================================================================
-- Este script primeiro verifica o schema real de core_profiles e depois
-- executa o diagnóstico usando apenas colunas que existem
-- ============================================================================

-- ============================================================================
-- 0️⃣ VERIFICAR SCHEMA DE CORE_PROFILES
-- ============================================================================
-- Execute este bloco primeiro para ver quais colunas existem
-- ============================================================================

SELECT 
  column_name as "Coluna",
  data_type as "Tipo",
  is_nullable as "Nullable"
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'core_profiles'
ORDER BY ordinal_position;

-- ============================================================================
-- 1️⃣ ROLES CADASTRADOS EM CORE_PROFILES (VERSÃO SEGURA)
-- ============================================================================
-- Usa apenas colunas garantidas: user_id, email, role, status, created_at
-- Remove hub_company_id e name que não existem
-- ============================================================================

SELECT 
  cp.user_id as "User ID",
  cp.email as "Email",
  cp.role as "Role (core_profiles)",
  cp.status as "Status",
  cp.created_at as "Criado em"
FROM core_profiles cp
ORDER BY cp.created_at DESC;

-- ============================================================================
-- 2️⃣ ROLES CADASTRADOS EM USER_ROLES (TABELA ANTIGA)
-- ============================================================================

SELECT 
  ur.user_id as "User ID",
  ur.role as "Role (user_roles)",
  ur.created_at as "Criado em"
FROM user_roles ur
ORDER BY ur.created_at DESC;

-- ============================================================================
-- 3️⃣ USUÁRIOS COM ROLES DUPLICADOS EM USER_ROLES
-- ============================================================================

SELECT 
  user_id as "User ID",
  COUNT(*) as "Quantidade de Roles",
  STRING_AGG(role, ', ') as "Roles"
FROM user_roles
GROUP BY user_id
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC;

-- ============================================================================
-- 4️⃣ USUÁRIOS COM MÚLTIPLAS ENTRADAS EM CORE_PROFILES
-- ============================================================================

SELECT 
  user_id as "User ID",
  COUNT(*) as "Quantidade de Entradas",
  STRING_AGG(role, ', ') as "Roles"
FROM core_profiles
GROUP BY user_id
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC;

-- ============================================================================
-- 5️⃣ COMPARAÇÃO: ROLES DIFERENTES ENTRE CORE_PROFILES E USER_ROLES
-- ============================================================================

SELECT 
  cp.user_id as "User ID",
  cp.email as "Email",
  cp.role as "Role em core_profiles",
  ur.role as "Role em user_roles",
  CASE 
    WHEN cp.role = ur.role THEN '✅ Igual'
    ELSE '❌ Diferente'
  END as "Status"
FROM core_profiles cp
LEFT JOIN user_roles ur ON cp.user_id = ur.user_id
WHERE cp.role != ur.role OR ur.role IS NULL
ORDER BY cp.email;

-- ============================================================================
-- 6️⃣ CONTAGEM DE USUÁRIOS POR ROLE
-- ============================================================================

-- Core Profiles
SELECT 
  'core_profiles' as "Tabela",
  role as "Role",
  COUNT(*) as "Quantidade"
FROM core_profiles
GROUP BY role
ORDER BY COUNT(*) DESC;

-- User Roles
SELECT 
  'user_roles' as "Tabela",
  role as "Role",
  COUNT(*) as "Quantidade"
FROM user_roles
GROUP BY role
ORDER BY COUNT(*) DESC;

-- ============================================================================
-- 7️⃣ USUÁRIOS SEM ROLE EM USER_ROLES
-- ============================================================================

SELECT 
  cp.user_id as "User ID",
  cp.email as "Email",
  cp.role as "Role em core_profiles"
FROM core_profiles cp
LEFT JOIN user_roles ur ON cp.user_id = ur.user_id
WHERE ur.user_id IS NULL
ORDER BY cp.email;

-- ============================================================================
-- INSTRUÇÕES DE USO
-- ============================================================================
-- 1. Execute o bloco 0️⃣ primeiro para ver o schema real de core_profiles
-- 2. Se existir coluna de nome (full_name, display_name, etc.), você pode
--    adicionar manualmente no SELECT do bloco 1️⃣
-- 3. Se existir coluna de empresa (company_id, hub_company_id, etc.), você pode
--    adicionar JOIN manualmente no bloco 1️⃣
-- 4. Execute os blocos 1️⃣ a 7️⃣ em sequência
-- 5. Preste atenção especial aos resultados de 3️⃣, 4️⃣, 5️⃣ e 7️⃣
-- ============================================================================
