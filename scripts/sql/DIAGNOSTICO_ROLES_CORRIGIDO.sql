-- ============================================================================
-- DIAGNÓSTICO DE ROLES - VERSÃO FINAL (SCHEMA REAL)
-- ============================================================================
-- Este script usa APENAS colunas que existem em core_profiles:
-- user_id, email, first_name, last_name, role, role_id, status, created_at
-- SEM hub_company_id, SEM name, SEM JOINs com empresas
-- ============================================================================

-- ============================================================================
-- 0️⃣ VERIFICAR SCHEMA DE CORE_PROFILES
-- ============================================================================
-- Execute este bloco primeiro para confirmar quais colunas existem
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
-- 1️⃣ ROLES CADASTRADOS EM CORE_PROFILES
-- ============================================================================
-- Usa apenas colunas existentes: user_id, email, first_name, last_name, 
-- role, role_id, status, created_at
-- ============================================================================

SELECT 
  cp.user_id as "User ID",
  cp.email as "Email",
  cp.first_name as "Nome",
  cp.last_name as "Sobrenome",
  cp.role as "Role",
  cp.role_id as "Role ID",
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
  cp.first_name || ' ' || cp.last_name as "Nome Completo",
  cp.role as "Role em core_profiles",
  ur.role as "Role em user_roles",
  CASE 
    WHEN cp.role = ur.role THEN '✅ Igual'
    WHEN ur.role IS NULL THEN '⚠️ Sem role em user_roles'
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
  cp.first_name || ' ' || cp.last_name as "Nome Completo",
  cp.role as "Role em core_profiles",
  cp.status as "Status"
FROM core_profiles cp
LEFT JOIN user_roles ur ON cp.user_id = ur.user_id
WHERE ur.user_id IS NULL
ORDER BY cp.email;

-- ============================================================================
-- 8️⃣ RESUMO DE ROLES E PERMISSÕES
-- ============================================================================

SELECT 
  cp.role as "Role",
  COUNT(*) as "Total Usuários",
  COUNT(CASE WHEN cp.can_access_crm THEN 1 END) as "CRM",
  COUNT(CASE WHEN cp.can_see_reports THEN 1 END) as "Relatórios",
  COUNT(CASE WHEN cp.can_see_financial THEN 1 END) as "Financeiro",
  COUNT(CASE WHEN cp.is_active THEN 1 END) as "Ativos"
FROM core_profiles cp
GROUP BY cp.role
ORDER BY COUNT(*) DESC;

-- ============================================================================
-- INSTRUÇÕES DE USO
-- ============================================================================
-- 1. Execute o bloco 0️⃣ primeiro para confirmar o schema
-- 2. Execute os blocos 1️⃣ a 8️⃣ em sequência
-- 3. Preste atenção especial aos resultados de 3️⃣, 4️⃣, 5️⃣ e 7️⃣
-- 4. O bloco 8️⃣ mostra um resumo de permissões por role
-- 
-- IMPORTANTE: Este script usa APENAS colunas que existem em core_profiles
-- conforme o schema real do banco. Não há referências a hub_company_id ou
-- name (usa first_name e last_name separadamente).
-- ============================================================================
