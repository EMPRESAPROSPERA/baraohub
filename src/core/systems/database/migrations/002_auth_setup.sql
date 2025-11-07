-- Migration 002: Auth Setup
-- Funções de autenticação seguras

-- Função para aprovar usuário
CREATE OR REPLACE FUNCTION secure_approve_user(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = user_uuid;
  
  INSERT INTO core_profiles (user_id, email, access_level)
  SELECT id, email, 'user'
  FROM auth.users 
  WHERE id = user_uuid
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

-- Função para rejeitar usuário
CREATE OR REPLACE FUNCTION secure_reject_user(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  DELETE FROM auth.users WHERE id = user_uuid;
END;
$$;

-- Função para atualizar role do usuário
CREATE OR REPLACE FUNCTION secure_update_user_role(user_uuid UUID, new_role TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  UPDATE core_profiles 
  SET access_level = new_role, updated_at = NOW()
  WHERE user_id = user_uuid;
END;
$$;

-- Função para atualizar status do usuário
CREATE OR REPLACE FUNCTION secure_update_user_status(user_uuid UUID, is_active BOOLEAN)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  UPDATE auth.users 
  SET banned_until = CASE WHEN is_active THEN NULL ELSE '9999-12-31'::timestamp END
  WHERE id = user_uuid;
END;
$$;

-- Trigger para novos usuários
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  INSERT INTO core_profiles (user_id, email, access_level)
  VALUES (NEW.id, NEW.email, 'user');
  RETURN NEW;
END;
$$;

-- Criar trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();