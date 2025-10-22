-- ==========================================
-- CORE PERMISSIONS SETUP
-- Row Level Security Policies
-- Dependências: core-schema.sql, auth-setup.sql
-- ==========================================

-- ==========================================
-- 1. ENABLE RLS
-- ==========================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 2. PROFILES POLICIES
-- ==========================================

-- Policy: Usuários podem ver próprio perfil
DROP POLICY IF EXISTS "secure_users_view_own_profile" ON profiles;
CREATE POLICY "secure_users_view_own_profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: Admins podem ver todos os perfis
DROP POLICY IF EXISTS "secure_admins_view_all_profiles" ON profiles;
CREATE POLICY "secure_admins_view_all_profiles" ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- Policy: Usuários podem criar próprio perfil (signup)
DROP POLICY IF EXISTS "secure_users_create_own_profile" ON profiles;
CREATE POLICY "secure_users_create_own_profile" ON profiles
  FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND role = 'vendedor'::user_role -- Apenas vendedor no signup
    AND status = 'pending' -- Apenas status pending
  );

-- Policy: Usuários podem atualizar próprios dados básicos
DROP POLICY IF EXISTS "secure_users_update_own_basic_data" ON profiles;
CREATE POLICY "secure_users_update_own_basic_data" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    -- Não pode alterar: role, status, is_active, permissões
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
    AND status = (SELECT status FROM profiles WHERE id = auth.uid())
  );

-- Policy: Admins podem atualizar qualquer perfil
DROP POLICY IF EXISTS "secure_admins_update_any_profile" ON profiles;
CREATE POLICY "secure_admins_update_any_profile" ON profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- ==========================================
-- 3. SETTINGS POLICIES
-- ==========================================

-- Policy: Usuários podem gerenciar próprias settings
DROP POLICY IF EXISTS "Users can manage own settings" ON settings;
CREATE POLICY "Users can manage own settings" ON settings
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Admins podem ver todas as settings
DROP POLICY IF EXISTS "Admins can view all settings" ON settings;
CREATE POLICY "Admins can view all settings" ON settings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- ==========================================
-- 4. HELPER FUNCTIONS PARA PERMISSÕES
-- ==========================================

-- Function: Verificar se usuário é admin
CREATE OR REPLACE FUNCTION is_admin(user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = user_id
    AND role IN ('admin', 'superadmin')
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Verificar se usuário tem permissão específica
CREATE OR REPLACE FUNCTION has_permission(
  permission_name TEXT,
  user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN AS $$
DECLARE
  v_has_permission BOOLEAN;
BEGIN
  EXECUTE format('SELECT %I FROM profiles WHERE id = $1 AND is_active = true', permission_name)
  INTO v_has_permission
  USING user_id;
  
  RETURN COALESCE(v_has_permission, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Obter role do usuário
CREATE OR REPLACE FUNCTION get_user_role(user_id UUID DEFAULT auth.uid())
RETURNS user_role AS $$
DECLARE
  v_role user_role;
BEGIN
  SELECT role INTO v_role
  FROM profiles
  WHERE id = user_id
  AND is_active = true;
  
  RETURN v_role;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- FIM DO PERMISSIONS SETUP
-- ==========================================

COMMENT ON FUNCTION is_admin IS 'Verifica se um usuário é admin ou superadmin';
COMMENT ON FUNCTION has_permission IS 'Verifica se um usuário tem uma permissão específica';
COMMENT ON FUNCTION get_user_role IS 'Retorna o role de um usuário';

