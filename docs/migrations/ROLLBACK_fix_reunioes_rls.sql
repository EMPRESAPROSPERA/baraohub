-- ============================================
-- ROLLBACK: Remover políticas com recursão infinita
-- ============================================
-- 
-- PROBLEMA: As políticas criadas em FIX_reunioes_participants_rls.sql
-- causam recursão infinita porque fazem SELECT na própria tabela
-- dentro da condição USING da policy.
--
-- SOLUÇÃO: Remover as políticas problemáticas e restaurar
-- políticas simples que funcionam.
-- ============================================

-- ============================================
-- 1. REMOVER TODAS AS POLÍTICAS EXISTENTES
-- ============================================

-- Remover TODAS as políticas de core_user_companies
DROP POLICY IF EXISTS "Users can view company associations for their company" ON core_user_companies;
DROP POLICY IF EXISTS "Users can view their company associations" ON core_user_companies;
DROP POLICY IF EXISTS "Admins can view all company associations" ON core_user_companies;

-- Remover TODAS as políticas de core_profiles
DROP POLICY IF EXISTS "Users can view profiles from their company" ON core_profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON core_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON core_profiles;

-- ============================================
-- 2. CRIAR FUNÇÃO SECURITY DEFINER (evita recursão)
-- ============================================

-- Função para verificar se usuário é admin/manager SEM recursão
CREATE OR REPLACE FUNCTION public.user_is_admin_or_manager()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT role INTO v_role
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  RETURN v_role IN ('superadmin', 'admin', 'manager');
END;
$$;

-- ============================================
-- 3. RESTAURAR POLÍTICAS FUNCIONAIS SIMPLES
-- ============================================

-- Policy para core_user_companies: usuários veem seus próprios registros
CREATE POLICY "Users can view their company associations"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy adicional: admins/managers veem todas as associações
CREATE POLICY "Admins can view all company associations"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  public.user_is_admin_or_manager()
);

-- Policy para core_profiles: usuários veem seu próprio perfil
CREATE POLICY "Users can view their own profile"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy adicional: admins/managers veem todos os perfis
CREATE POLICY "Admins can view all profiles"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  public.user_is_admin_or_manager()
);

-- ============================================
-- 3. VALIDAÇÃO
-- ============================================
-- Após aplicar este ROLLBACK:
-- 1. Login deve funcionar normalmente sem erro de recursão
-- 2. Usuários veem seus próprios perfis
-- 3. Se precisar que admins vejam participantes, implementar via
--    lógica de aplicação, não via RLS (devido ao risco de recursão)
-- 
-- Para aplicar: Execute este SQL no SQL Editor do Supabase Dashboard
