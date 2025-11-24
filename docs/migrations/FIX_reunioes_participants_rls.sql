-- ============================================
-- FIX: Permitir admin e gerentes visualizarem participantes para reuniões
-- ============================================
-- 
-- PROBLEMA: Apenas superadmin consegue ver lista de participantes no modal
-- de agendamento de reuniões. Admin e gerentes não conseguem ver.
--
-- CAUSA: Políticas RLS nas tabelas core_user_companies e core_profiles
-- estão muito restritivas.
--
-- SOLUÇÃO: Ajustar políticas SELECT para permitir que usuários vejam
-- outros usuários da mesma empresa, desde que sejam admin ou gerente.
-- ============================================

-- ============================================
-- 1. AJUSTAR RLS em core_user_companies
-- ============================================

-- Remover política antiga se existir
DROP POLICY IF EXISTS "Users can view company associations" ON core_user_companies;

-- Criar nova política que permite:
-- - Superadmin ver tudo
-- - Admin e gerentes ver usuários da própria empresa
CREATE POLICY "Users can view company associations for their company"
ON core_user_companies
FOR SELECT
TO authenticated
USING (
  -- Superadmin vê tudo
  EXISTS (
    SELECT 1 FROM core_profiles
    WHERE core_profiles.user_id = auth.uid()
    AND core_profiles.role = 'superadmin'
  )
  OR
  -- Admin e gerentes veem usuários da própria empresa
  EXISTS (
    SELECT 1 FROM core_profiles p
    JOIN core_user_companies uc ON uc.user_id = p.user_id
    WHERE p.user_id = auth.uid()
    AND uc.company_id = core_user_companies.company_id
    AND p.role IN ('admin', 'manager', 'gerente_geral', 'gerente_comercial', 
                   'gerente_rh', 'gerente_financeiro', 'gerente_marketing',
                   'gerente_producao', 'gerente_logistica', 'admin_grupo')
  )
  OR
  -- Usuário vê seus próprios registros
  user_id = auth.uid()
);

-- ============================================
-- 2. AJUSTAR RLS em core_profiles
-- ============================================

-- Remover política antiga se existir
DROP POLICY IF EXISTS "Users can view profiles" ON core_profiles;

-- Criar nova política que permite:
-- - Superadmin ver todos os perfis
-- - Admin e gerentes ver perfis de usuários da mesma empresa
CREATE POLICY "Users can view profiles from their company"
ON core_profiles
FOR SELECT
TO authenticated
USING (
  -- Superadmin vê todos os perfis
  EXISTS (
    SELECT 1 FROM core_profiles cp
    WHERE cp.user_id = auth.uid()
    AND cp.role = 'superadmin'
  )
  OR
  -- Admin e gerentes veem perfis de usuários da mesma empresa
  EXISTS (
    SELECT 1 FROM core_profiles p
    JOIN core_user_companies uc1 ON uc1.user_id = p.user_id
    JOIN core_user_companies uc2 ON uc2.user_id = core_profiles.user_id
    WHERE p.user_id = auth.uid()
    AND uc1.company_id = uc2.company_id
    AND p.role IN ('admin', 'manager', 'gerente_geral', 'gerente_comercial', 
                   'gerente_rh', 'gerente_financeiro', 'gerente_marketing',
                   'gerente_producao', 'gerente_logistica', 'admin_grupo')
  )
  OR
  -- Usuário vê seu próprio perfil
  user_id = auth.uid()
);

-- ============================================
-- 3. VALIDAÇÃO
-- ============================================
-- Após aplicar esta migration:
-- 1. Admin e gerentes devem ver lista de participantes no modal de reunião
-- 2. Lista deve mostrar todos os usuários da empresa atual
-- 3. Superadmin continua vendo tudo normalmente
-- 
-- Para aplicar: Execute este SQL no SQL Editor do Supabase Dashboard
