-- ============================================
-- ROLLBACK DE EMERGÊNCIA - RESTAURAR ACESSO
-- ============================================
-- Remove todas as políticas RLS criadas que estão
-- bloqueando o acesso ao sistema
-- ============================================

-- ============================================
-- 1. REMOVER POLÍTICAS CRIADAS
-- ============================================

-- Remover políticas de core_user_companies
DROP POLICY IF EXISTS "Users can view their company associations" ON core_user_companies;
DROP POLICY IF EXISTS "Admins can view all company associations" ON core_user_companies;

-- Remover políticas de core_profiles  
DROP POLICY IF EXISTS "Users can view their own profile" ON core_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON core_profiles;

-- ============================================
-- 2. REMOVER FUNÇÃO CRIADA
-- ============================================

DROP FUNCTION IF EXISTS public.get_user_role_safe();

-- ============================================
-- 3. DESABILITAR RLS TEMPORARIAMENTE (EMERGÊNCIA)
-- ============================================

ALTER TABLE core_user_companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE core_profiles DISABLE ROW LEVEL SECURITY;

-- ============================================
-- FIM DO ROLLBACK
-- ============================================
-- Após executar este script, você conseguirá fazer login
-- e acessar o sistema normalmente
-- ============================================
