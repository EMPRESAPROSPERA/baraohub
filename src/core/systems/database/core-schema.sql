-- ==========================================
-- CORE DATABASE SCHEMA
-- Tabelas fundamentais do sistema
-- Dependências: Supabase Auth (auth.users)
-- ==========================================

-- ==========================================
-- 1. ENUM TYPES
-- ==========================================

-- User Role Enum
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM (
    'superadmin',
    'admin',
    'supervisor',
    'vendedor',
    'marketing',
    'parceiro',
    'indicador'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ==========================================
-- 2. PROFILES TABLE
-- Perfis de usuários com permissões
-- ==========================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Dados Pessoais
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  avatar_url TEXT,
  
  -- Status e Aprovação
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_active BOOLEAN DEFAULT true,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  
  -- Role e Permissões Base
  role user_role DEFAULT 'vendedor'::user_role,
  
  -- Permissões Comerciais (CRM)
  can_access_crm BOOLEAN,
  can_import_leads BOOLEAN,
  can_see_all_deals BOOLEAN,
  can_access_proposals BOOLEAN,
  
  -- Permissões de Comunicação
  can_mass_whatsapp BOOLEAN,
  can_mass_email BOOLEAN,
  
  -- Permissões Financeiras
  can_see_financial BOOLEAN,
  
  -- Permissões de Marketing
  can_create_campaigns BOOLEAN,
  can_create_copy BOOLEAN,
  can_design_creatives BOOLEAN,
  can_manage_traffic BOOLEAN,
  
  -- Permissões de Relatórios
  can_see_reports BOOLEAN,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_role CHECK (role::TEXT IN ('superadmin', 'admin', 'supervisor', 'vendedor', 'marketing', 'parceiro', 'indicador'))
);

-- Comentários
COMMENT ON TABLE profiles IS 'Perfis de usuários com roles e permissões granulares';
COMMENT ON COLUMN profiles.role IS 'Role principal do usuário (superadmin, admin, supervisor, vendedor, marketing, parceiro, indicador)';
COMMENT ON COLUMN profiles.status IS 'Status de aprovação do usuário (pending, approved, rejected)';
COMMENT ON COLUMN profiles.is_active IS 'Indica se o usuário está ativo no sistema';

-- ==========================================
-- 3. SETTINGS TABLE
-- Configurações por usuário
-- ==========================================

CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Configuração
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(user_id, key, category)
);

COMMENT ON TABLE settings IS 'Configurações customizadas por usuário';
COMMENT ON COLUMN settings.key IS 'Chave da configuração (ex: theme, language, notifications)';
COMMENT ON COLUMN settings.value IS 'Valor da configuração em formato JSON';
COMMENT ON COLUMN settings.category IS 'Categoria da configuração (ex: ui, system, module)';

-- ==========================================
-- 4. INDEXES
-- ==========================================

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

-- Settings
CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);

-- ==========================================
-- 5. TRIGGERS
-- ==========================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger para settings
DROP TRIGGER IF EXISTS update_settings_updated_at ON settings;
CREATE TRIGGER update_settings_updated_at
  BEFORE UPDATE ON settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ==========================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ==========================================

-- Habilitar RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "Users can update own basic data" ON profiles;
CREATE POLICY "Users can update own basic data" ON profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM profiles WHERE id = auth.uid()) -- Não pode alterar próprio role
  );

DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

-- Settings Policies  
DROP POLICY IF EXISTS "Users can manage own settings" ON settings;
CREATE POLICY "Users can manage own settings" ON settings
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ==========================================
-- FIM DO CORE SCHEMA
-- ==========================================

