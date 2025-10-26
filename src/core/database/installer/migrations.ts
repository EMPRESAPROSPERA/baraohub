import HUB_MULTI_TENANCY_SQL from '../../../../supabase/migrations/20251026120000_hub_multi_tenancy.sql?raw';

/**
 * Migrations do Core Database
 *
 * Este arquivo centraliza todas as migrations SQL como constantes string
 * para uso programático no sistema de instalação.
 */

// Migration 001: Core Schema
export const MIGRATION_001_CORE_SCHEMA = `
-- Migration 001: Core Schema
-- Criação das tabelas fundamentais do sistema

-- Enum para roles de usuário
CREATE TYPE user_role AS ENUM ('superadmin', 'admin', 'manager', 'user');

-- Tabela de perfis de usuário
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  access_level TEXT DEFAULT 'user',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB,
  description TEXT,
  category TEXT DEFAULT 'general',
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_access_level ON profiles(access_level);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_settings_category ON settings(category);
`;

// Migration 002: Auth Setup
export const MIGRATION_002_AUTH_SETUP = `
-- Migration 002: Auth Setup
-- Funções de autenticação seguras

-- Função para aprovar usuário
CREATE OR REPLACE FUNCTION secure_approve_user(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = user_uuid;
  
  INSERT INTO profiles (user_id, email, access_level)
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
SET search_path = public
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
SET search_path = public
AS $$
BEGIN
  UPDATE profiles 
  SET access_level = new_role, updated_at = NOW()
  WHERE user_id = user_uuid;
END;
$$;

-- Função para atualizar status do usuário
CREATE OR REPLACE FUNCTION secure_update_user_status(user_uuid UUID, is_active BOOLEAN)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
AS $$
BEGIN
  INSERT INTO profiles (user_id, email, access_level)
  VALUES (NEW.id, NEW.email, 'user');
  RETURN NEW;
END;
$$;

-- Criar trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
`;

// Migration 003: Permissions Setup
export const MIGRATION_003_PERMISSIONS_SETUP = `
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
SET search_path = public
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
SET search_path = public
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
SET search_path = public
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
`;

// Migration 004: Module Access System
export const MIGRATION_004_MODULE_ACCESS_SYSTEM = `
-- Migration 004: Module Access System
-- Sistema de controle de acesso a módulos

-- Tabela de regras de acesso a módulos
CREATE TABLE IF NOT EXISTS module_access_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  access_level TEXT NOT NULL,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de níveis de acesso
CREATE TABLE IF NOT EXISTS access_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de roles de usuário
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de logs de auditoria
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_module_access_rules_module_id ON module_access_rules(module_id);
CREATE INDEX IF NOT EXISTS idx_module_access_rules_access_level ON module_access_rules(access_level);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
`;

// Migration 005: Storage Buckets
export const MIGRATION_005_STORAGE_BUCKETS = `
-- Migration 005: Storage Buckets
-- Configuração de buckets de armazenamento

-- NOTA: Criação de buckets é feita via Supabase Storage API
-- Este arquivo serve como documentação das políticas necessárias

-- Comentário: Buckets são criados programaticamente via:
-- supabase.storage.createBucket('avatars', { public: true })
-- supabase.storage.createBucket('documents', { public: false })
-- supabase.storage.createBucket('uploads', { public: false })
`;

// Migration 006: Seeds
export const MIGRATION_006_SEEDS = `
-- Migration 006: Seeds
-- Dados iniciais do sistema

-- Inserir níveis de acesso padrão
INSERT INTO access_levels (name, description, permissions) VALUES
('superadmin', 'Super Administrador', '{"all": true}'::jsonb),
('admin', 'Administrador', '{"users": true, "settings": true, "modules": true}'::jsonb),
('manager', 'Gerente', '{"users": true, "reports": true}'::jsonb),
('user', 'Usuário', '{"profile": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Inserir roles de usuário padrão
INSERT INTO user_roles (name, description, permissions) VALUES
('superadmin', 'Super Administrador', '{"all": true}'::jsonb),
('admin', 'Administrador', '{"users": true, "settings": true}'::jsonb),
('manager', 'Gerente', '{"users": true, "reports": true}'::jsonb),
('user', 'Usuário', '{"profile": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Inserir regras de acesso para módulos core
INSERT INTO module_access_rules (module_id, access_level, permissions) VALUES
('core', 'superadmin', '{"all": true}'::jsonb),
('core', 'admin', '{"users": true, "settings": true}'::jsonb),
('configuracoes', 'admin', '{"all": true}'::jsonb),
('configuracoes', 'manager', '{"view": true}'::jsonb)
ON CONFLICT DO NOTHING;

-- Inserir configurações padrão
INSERT INTO settings (key, value, description, category, is_public) VALUES
('app_name', '"MP Consórcio"', 'Nome da aplicação', 'general', true),
('app_version', '"2.0.0"', 'Versão da aplicação', 'general', true),
('maintenance_mode', 'false', 'Modo de manutenção', 'system', false),
('max_file_size', '10485760', 'Tamanho máximo de arquivo (bytes)', 'system', false)
ON CONFLICT (key) DO NOTHING;
`;

export const MIGRATION_007_HUB_MULTI_TENANCY = HUB_MULTI_TENANCY_SQL;

// Array de todas as migrations para uso no sistema
export const MIGRATIONS = [
  {
    id: '001',
    name: 'Core Schema',
    description: 'Criação das tabelas fundamentais (profiles, settings)',
    category: 'schema',
    sql: MIGRATION_001_CORE_SCHEMA
  },
  {
    id: '002',
    name: 'Auth Setup',
    description: 'Funções de autenticação e triggers',
    category: 'auth',
    sql: MIGRATION_002_AUTH_SETUP
  },
  {
    id: '003',
    name: 'Permissions Setup',
    description: 'RLS policies e funções de permissão',
    category: 'security',
    sql: MIGRATION_003_PERMISSIONS_SETUP
  },
  {
    id: '004',
    name: 'Module Access System',
    description: 'Sistema de controle de acesso a módulos',
    category: 'access',
    sql: MIGRATION_004_MODULE_ACCESS_SYSTEM
  },
  {
    id: '005',
    name: 'Storage Buckets',
    description: 'Configuração de buckets de armazenamento',
    category: 'storage',
    sql: MIGRATION_005_STORAGE_BUCKETS
  },
  {
    id: '006',
    name: 'Seeds',
    description: 'Dados iniciais do sistema',
    category: 'data',
    sql: MIGRATION_006_SEEDS
  },
  {
    id: '007',
    name: 'Hub Multi-Tenancy (Empresas)',
    description: 'Sistema completo de multi-tenancy: grupos organizacionais, empresas, unidades de negócio, escopos e configurações por módulo',
    category: 'schema',
    sql: MIGRATION_007_HUB_MULTI_TENANCY
  }
];
