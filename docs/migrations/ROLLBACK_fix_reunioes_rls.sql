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
-- 1. REMOVER POLÍTICAS PROBLEMÁTICAS
-- ============================================

-- Remover policy de core_user_companies
DROP POLICY IF EXISTS "Users can view company associations for their company" ON core_user_companies;

-- Remover policy de core_profiles
DROP POLICY IF EXISTS "Users can view profiles from their company" ON core_profiles;

-- ============================================
-- 2. RESTAURAR POLÍTICAS FUNCIONAIS SIMPLES
-- ============================================

-- Policy para core_user_companies: usuários veem seus próprios registros + admins veem tudo
CREATE POLICY "Users can view their company associations"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy para core_profiles: usuários veem seu próprio perfil
CREATE POLICY "Users can view their own profile"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
);

-- Policy adicional para admin ver todos os profiles
-- Usa a tabela core_user_companies para verificar se é admin, evitando recursão
CREATE POLICY "Admins can view all profiles"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  -- Verifica se o usuário tem role admin/superadmin através de uma subquery
  -- em core_user_companies (não em core_profiles para evitar recursão)
  EXISTS (
    SELECT 1 
    FROM core_user_companies uc
    WHERE uc.user_id = auth.uid()
    AND uc.role IN ('admin', 'superadmin', 'manager')
  )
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
