-- ==========================================
-- CORE AUTH SETUP
-- Functions seguras para gestão de usuários
-- Dependências: core-schema.sql
-- ==========================================

-- ==========================================
-- 1. SECURE USER APPROVAL
-- ==========================================

CREATE OR REPLACE FUNCTION secure_approve_user(
  p_user_id UUID,
  p_role user_role DEFAULT 'vendedor'::user_role
)
RETURNS VOID AS $$
DECLARE
  v_current_user_role user_role;
BEGIN
  -- Verificar se usuário atual é admin
  SELECT role INTO v_current_user_role
  FROM core_profiles
  WHERE id = auth.uid();
  
  IF v_current_user_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Apenas administradores podem aprovar usuários';
  END IF;
  
  -- Atualizar perfil do usuário
  UPDATE core_profiles
  SET 
    status = 'approved',
    role = p_role,
    is_active = true,
    approved_by = auth.uid(),
    approved_at = NOW()
  WHERE id = p_user_id;
  
  -- Log de auditoria
  INSERT INTO core_audit_logs (user_id, action, module, table_name, record_id, new_values)
  VALUES (
    auth.uid(),
    'approve_user',
    'auth',
    'core_profiles',
    p_user_id,
    jsonb_build_object('role', p_role, 'status', 'approved')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 2. SECURE USER REJECTION
-- ==========================================

CREATE OR REPLACE FUNCTION secure_reject_user(
  p_user_id UUID,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_current_user_role user_role;
BEGIN
  -- Verificar se usuário atual é admin
  SELECT role INTO v_current_user_role
  FROM core_profiles
  WHERE id = auth.uid();
  
  IF v_current_user_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Apenas administradores podem rejeitar usuários';
  END IF;
  
  -- Atualizar perfil do usuário
  UPDATE core_profiles
  SET 
    status = 'rejected',
    is_active = false,
    rejection_reason = p_reason,
    approved_by = auth.uid(),
    approved_at = NOW()
  WHERE id = p_user_id;
  
  -- Log de auditoria
  INSERT INTO core_audit_logs (user_id, action, module, table_name, record_id, new_values)
  VALUES (
    auth.uid(),
    'reject_user',
    'auth',
    'core_profiles',
    p_user_id,
    jsonb_build_object('status', 'rejected', 'reason', p_reason)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 3. SECURE ROLE UPDATE
-- ==========================================

CREATE OR REPLACE FUNCTION secure_update_user_role(
  p_user_id UUID,
  p_new_role user_role
)
RETURNS VOID AS $$
DECLARE
  v_current_user_role user_role;
  v_old_role user_role;
BEGIN
  -- Verificar se usuário atual é admin
  SELECT role INTO v_current_user_role
  FROM core_profiles
  WHERE id = auth.uid();
  
  IF v_current_user_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar roles';
  END IF;
  
  -- Prevenir auto-escalação de privilégios
  IF p_user_id = auth.uid() AND p_new_role IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Não é permitido alterar o próprio role para admin';
  END IF;
  
  -- Obter role antiga
  SELECT role INTO v_old_role FROM core_profiles WHERE id = p_user_id;
  
  -- Atualizar role
  UPDATE core_profiles
  SET role = p_new_role
  WHERE id = p_user_id;
  
  -- Log de auditoria
  INSERT INTO core_audit_logs (user_id, action, module, table_name, record_id, old_values, new_values)
  VALUES (
    auth.uid(),
    'update_user_role',
    'auth',
    'core_profiles',
    p_user_id,
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', p_new_role)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 4. SECURE USER STATUS UPDATE
-- ==========================================

CREATE OR REPLACE FUNCTION secure_update_user_status(
  p_user_id UUID,
  p_status TEXT,
  p_is_active BOOLEAN DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  v_current_user_role user_role;
BEGIN
  -- Verificar se usuário atual é admin
  SELECT role INTO v_current_user_role
  FROM core_profiles
  WHERE id = auth.uid();
  
  IF v_current_user_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Apenas administradores podem alterar status de usuários';
  END IF;
  
  -- Atualizar status
  UPDATE core_profiles
  SET 
    status = p_status,
    is_active = COALESCE(p_is_active, is_active)
  WHERE id = p_user_id;
  
  -- Log de auditoria
  INSERT INTO core_audit_logs (user_id, action, module, table_name, record_id, new_values)
  VALUES (
    auth.uid(),
    'update_user_status',
    'auth',
    'core_profiles',
    p_user_id,
    jsonb_build_object('status', p_status, 'is_active', p_is_active)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- 5. AUTO CREATE PROFILE ON SIGNUP
-- ==========================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO core_profiles (id, email, first_name, last_name, status, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'first_name',
    NEW.raw_user_meta_data->>'last_name',
    'pending', -- Usuários novos começam pendentes
    'vendedor'::user_role -- Role padrão
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- ==========================================
-- FIM DO AUTH SETUP
-- ==========================================

COMMENT ON FUNCTION secure_approve_user IS 'Aprova um usuário pendente (somente admins)';
COMMENT ON FUNCTION secure_reject_user IS 'Rejeita um usuário pendente (somente admins)';
COMMENT ON FUNCTION secure_update_user_role IS 'Atualiza role de usuário com validações de segurança (somente admins)';
COMMENT ON FUNCTION secure_update_user_status IS 'Atualiza status de usuário (somente admins)';
COMMENT ON FUNCTION handle_new_user IS 'Cria perfil automaticamente quando novo usuário se registra';

