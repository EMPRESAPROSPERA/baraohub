-- ============================================
-- CRIAR POLÍTICAS RLS CORRETAS PARA REUNIÕES
-- ============================================
-- 
-- Este script cria policies funcionais usando SECURITY DEFINER
-- para evitar recursão infinita ao verificar roles
-- ============================================

-- ============================================
-- 1. REMOVER POLÍTICAS EXISTENTES (se houver)
-- ============================================

-- Remover políticas de core_user_companies
DROP POLICY IF EXISTS "Users can view their company associations" ON core_user_companies;
DROP POLICY IF EXISTS "Admins can view all company associations" ON core_user_companies;

-- Remover políticas de core_profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON core_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON core_profiles;

-- ============================================
-- 2. CRIAR FUNÇÃO HELPER (evita recursão)
-- ============================================

CREATE OR REPLACE FUNCTION public.get_user_role_safe()
RETURNS core_user_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role core_user_role;
BEGIN
  SELECT role INTO v_role
  FROM core_profiles
  WHERE user_id = auth.uid()
  LIMIT 1;
  
  RETURN v_role;
END;
$$;

-- ============================================
-- 3. POLÍTICAS PARA core_user_companies
-- ============================================

-- Policy: Usuários veem suas próprias associações
CREATE POLICY "Users can view their company associations"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy: Admins e managers veem todas as associações da empresa
CREATE POLICY "Admins can view all company associations"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  public.get_user_role_safe() IN ('superadmin', 'admin', 'manager')
);

-- ============================================
-- 4. POLÍTICAS PARA core_profiles
-- ============================================

-- Policy: Usuários veem seu próprio perfil
CREATE POLICY "Users can view their own profile"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy: Admins e managers veem todos os perfis
CREATE POLICY "Admins can view all profiles"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  public.get_user_role_safe() IN ('superadmin', 'admin', 'manager')
);

-- ============================================
-- 5. VALIDAÇÃO
-- ============================================
-- Após aplicar:
-- 1. Login deve funcionar sem recursão
-- 2. Admin e managers verão participantes nas reuniões
-- 3. Usuários regulares verão apenas seus próprios dados
-- ============================================
