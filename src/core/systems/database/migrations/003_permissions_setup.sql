-- Migration 003: Permissions Setup
-- RLS e políticas de segurança

-- Habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Política para profiles: usuários podem ver e editar apenas seu próprio perfil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Política para settings: apenas admins podem modificar
CREATE POLICY "Admins can manage settings" ON settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE user_id = auth.uid() 
      AND access_level IN ('admin', 'superadmin')
    )
  );

-- Política para settings públicas: todos podem ler
CREATE POLICY "Public settings are readable" ON settings
  FOR SELECT USING (is_public = true);

-- Função helper para verificar se é admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND access_level IN ('admin', 'superadmin')
  );
END;
$$;

-- Função helper para verificar permissão
CREATE OR REPLACE FUNCTION has_permission(permission_name TEXT)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND access_level IN ('admin', 'superadmin')
  );
END;
$$;

-- Função helper para obter role do usuário
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT access_level INTO user_role
  FROM profiles 
  WHERE user_id = auth.uid();
  
  RETURN COALESCE(user_role, 'user');
END;
$$;