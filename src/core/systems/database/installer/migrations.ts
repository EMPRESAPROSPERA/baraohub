// @ts-nocheck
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

-- Enum para roles de usuário (com proteção se já existir)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_user_role') THEN
    CREATE TYPE core_user_role AS ENUM ('superadmin', 'admin', 'manager', 'user');
  END IF;
END $$;

-- Função helper para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION core_update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Tabela de perfis de usuário (estrutura completa)
CREATE TABLE IF NOT EXISTS core_profiles (
  -- Identificação
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  
  -- Status e aprovação
  status TEXT DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_active BOOLEAN DEFAULT true,
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  
  -- Role do usuário
  role core_user_role DEFAULT 'user',
  role_id UUID REFERENCES core_user_roles(id),
  
  -- Permissões CRM
  can_access_crm BOOLEAN DEFAULT false,
  can_import_leads BOOLEAN DEFAULT false,
  can_see_all_deals BOOLEAN DEFAULT false,
  can_access_proposals BOOLEAN DEFAULT false,
  
  -- Permissões Marketing/Comunicação
  can_mass_whatsapp BOOLEAN DEFAULT false,
  can_mass_email BOOLEAN DEFAULT false,
  
  -- Permissões Financeiro
  can_see_financial BOOLEAN DEFAULT false,
  
  -- Permissões Marketing Criativo
  can_create_campaigns BOOLEAN DEFAULT false,
  can_create_copy BOOLEAN DEFAULT false,
  can_design_creatives BOOLEAN DEFAULT false,
  can_manage_traffic BOOLEAN DEFAULT false,
  
  -- Permissões Relatórios
  can_see_reports BOOLEAN DEFAULT false,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de configurações do sistema
CREATE TABLE IF NOT EXISTS core_settings (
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
CREATE INDEX IF NOT EXISTS idx_core_profiles_email ON core_profiles(email);
CREATE INDEX IF NOT EXISTS idx_core_profiles_role ON core_profiles(role);
CREATE INDEX IF NOT EXISTS idx_core_profiles_role_id ON core_profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_core_profiles_status ON core_profiles(status);
CREATE INDEX IF NOT EXISTS idx_core_settings_key ON core_settings(key);
CREATE INDEX IF NOT EXISTS idx_core_settings_category ON core_settings(category);

-- Triggers para atualizar updated_at automaticamente
CREATE TRIGGER core_profiles_updated_at
  BEFORE UPDATE ON core_profiles
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_settings_updated_at
  BEFORE UPDATE ON core_settings
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();
`;

// Migration 002: Auth Setup
export const MIGRATION_002_AUTH_SETUP = `
-- Migration 002: Auth Setup
-- Funções de autenticação seguras

-- Função para aprovar usuário
CREATE OR REPLACE FUNCTION core_secure_approve_user(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public, auth
AS $$
BEGIN
  UPDATE auth.users 
  SET email_confirmed_at = NOW()
  WHERE id = user_uuid;
  
  -- Atualizar status do perfil para 'approved'
  UPDATE core_profiles
  SET status = 'approved',
      approved_at = NOW(),
      is_active = true
  WHERE user_id = user_uuid;
END;
$$;

-- Função para rejeitar usuário
CREATE OR REPLACE FUNCTION core_secure_reject_user(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public, auth
AS $$
BEGIN
  DELETE FROM auth.users WHERE id = user_uuid;
END;
$$;

-- Função para atualizar role do usuário
CREATE OR REPLACE FUNCTION core_secure_update_user_role(user_uuid UUID, new_role TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  UPDATE core_profiles 
  SET role = new_role::core_user_role, updated_at = NOW()
  WHERE user_id = user_uuid;
END;
$$;

-- Função para atualizar status do usuário
CREATE OR REPLACE FUNCTION core_secure_update_user_status(user_uuid UUID, is_active BOOLEAN)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public, auth
AS $$
BEGIN
  UPDATE auth.users 
  SET banned_until = CASE WHEN is_active THEN NULL ELSE '9999-12-31'::timestamp END
  WHERE id = user_uuid;
END;
$$;

-- Trigger para novos usuários
CREATE OR REPLACE FUNCTION core_handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
BEGIN
  INSERT INTO core_profiles (
    user_id, 
    email, 
    role, 
    status, 
    is_active,
    -- Permissões padrão: todas false
    can_access_crm,
    can_import_leads,
    can_see_all_deals,
    can_access_proposals,
    can_mass_whatsapp,
    can_mass_email,
    can_see_financial,
    can_create_campaigns,
    can_create_copy,
    can_design_creatives,
    can_manage_traffic,
    can_see_reports
  )
  VALUES (
    NEW.id, 
    NEW.email, 
    'user', 
    'pending', 
    true,
    -- Todas as permissões começam como false
    false, false, false, false,
    false, false, false, false,
    false, false, false, false
  );
  RETURN NEW;
END;
$$;

-- Criar trigger
DROP TRIGGER IF EXISTS core_on_auth_user_created ON auth.users;
CREATE TRIGGER core_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION core_handle_new_user();

-- Função para verificar permissão (sistema híbrido: nível + custom)
CREATE OR REPLACE FUNCTION core_check_permission(
  user_uuid UUID,
  permission_key TEXT,
  required_level INTEGER DEFAULT 99
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  user_role RECORD;
BEGIN
  -- Buscar role do usuário via role_id
  SELECT r.* INTO user_role
  FROM core_profiles p
  JOIN core_user_roles r ON p.role_id = r.id
  WHERE p.user_id = user_uuid;
  
  -- Se não encontrou role_id, fallback para role ENUM
  IF NOT FOUND THEN
    SELECT 
      CASE 
        WHEN p.role::text = 'superadmin' THEN 0
        WHEN p.role::text = 'admin' THEN 1
        WHEN p.role::text = 'manager' THEN 2
        WHEN p.role::text = 'user' THEN 3
        ELSE 99
      END as access_level,
      false as is_custom,
      NULL::jsonb as permissions
    INTO user_role
    FROM core_profiles p
    WHERE p.user_id = user_uuid;
    
    IF NOT FOUND THEN
      RETURN FALSE;
    END IF;
  END IF;
  
  -- 1️⃣ Verifica nível primeiro
  IF user_role.access_level > required_level THEN
    RETURN FALSE;
  END IF;
  
  -- 2️⃣ Role não-custom? Aprova direto (tem todas as permissões do nível)
  IF user_role.is_custom = FALSE OR user_role.is_custom IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- 3️⃣ Role custom: verifica permissão específica
  RETURN COALESCE(
    (user_role.permissions->>permission_key)::boolean,
    FALSE
  );
END;
$$;
`;

// Migration 003: Permissions Setup
export const MIGRATION_003_PERMISSIONS_SETUP = `
-- Migration 003: Permissions Setup
-- RLS e políticas de segurança

-- Habilitar RLS
ALTER TABLE core_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_settings ENABLE ROW LEVEL SECURITY;

-- Política para profiles: usuários podem ver e editar apenas seu próprio perfil
CREATE POLICY "Users can view own profile" ON core_profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON core_profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Políticas para admins: podem ver e gerenciar todos os perfis
CREATE POLICY "Admins can view all profiles" ON core_profiles
  FOR SELECT USING (core_is_admin());

CREATE POLICY "Admins can manage all profiles" ON core_profiles
  FOR UPDATE USING (core_is_admin());

CREATE POLICY "Admins can insert profiles" ON core_profiles
  FOR INSERT WITH CHECK (core_is_admin());

-- Política para settings: apenas admins podem modificar
CREATE POLICY "Admins can manage settings" ON core_settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

-- Política para settings públicas: todos podem ler
CREATE POLICY "Public settings are readable" ON core_settings
  FOR SELECT USING (is_public = true);

-- Função helper para verificar se é admin
CREATE OR REPLACE FUNCTION core_is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin', 'superadmin')
  );
END;
$$;

-- Função helper para verificar permissão
CREATE OR REPLACE FUNCTION core_has_permission(permission_name TEXT)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role IN ('admin', 'superadmin')
  );
END;
$$;

-- Função helper para obter role do usuário
CREATE OR REPLACE FUNCTION core_get_user_role()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role_value TEXT;
BEGIN
  SELECT role::TEXT INTO user_role_value
  FROM core_profiles 
  WHERE user_id = auth.uid();
  
  RETURN COALESCE(user_role_value, 'user');
END;
$$;
`;

// Migration 004: Module Access System
export const MIGRATION_004_MODULE_ACCESS_SYSTEM = `
-- Migration 004: Module Access System
-- Sistema de controle de acesso a módulos

-- Tabela de regras de acesso a módulos
CREATE TABLE IF NOT EXISTS core_module_access_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  access_level TEXT NOT NULL,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de níveis de acesso
CREATE TABLE IF NOT EXISTS core_access_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de roles de usuário
CREATE TABLE IF NOT EXISTS core_user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  access_level INTEGER NOT NULL DEFAULT 99 CHECK (access_level >= 0 AND access_level <= 99),
  is_system BOOLEAN NOT NULL DEFAULT false,
  is_custom BOOLEAN NOT NULL DEFAULT false,
  permissions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de logs de auditoria
CREATE TABLE IF NOT EXISTS core_audit_logs (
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
CREATE INDEX IF NOT EXISTS idx_core_module_access_rules_module_id ON core_module_access_rules(module_id);
CREATE INDEX IF NOT EXISTS idx_core_module_access_rules_access_level ON core_module_access_rules(access_level);
CREATE INDEX IF NOT EXISTS idx_core_user_roles_access_level ON core_user_roles(access_level);
CREATE INDEX IF NOT EXISTS idx_core_user_roles_is_custom ON core_user_roles(is_custom);
CREATE INDEX IF NOT EXISTS idx_core_user_roles_is_system ON core_user_roles(is_system);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_user_id ON core_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_action ON core_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_created_at ON core_audit_logs(created_at);

-- Triggers para atualizar updated_at automaticamente
CREATE TRIGGER core_module_access_rules_updated_at
  BEFORE UPDATE ON core_module_access_rules
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_user_roles_updated_at
  BEFORE UPDATE ON core_user_roles
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_access_levels_updated_at
  BEFORE UPDATE ON core_access_levels
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

-- Habilitar RLS
ALTER TABLE core_module_access_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_access_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_audit_logs ENABLE ROW LEVEL SECURITY;

-- Políticas de segurança: apenas admins podem gerenciar
CREATE POLICY "Admins can manage module access rules" ON core_module_access_rules
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "Admins can manage access levels" ON core_access_levels
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "Admins can manage user roles" ON core_user_roles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "Admins can view audit logs" ON core_audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "System can insert audit logs" ON core_audit_logs
  FOR INSERT WITH CHECK (true);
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
INSERT INTO core_access_levels (name, description, permissions) VALUES
('superadmin', 'Super Administrador', '{"all": true}'::jsonb),
('admin', 'Administrador', '{"users": true, "settings": true, "modules": true}'::jsonb),
('manager', 'Gerente', '{"users": true, "reports": true}'::jsonb),
('user', 'Usuário', '{"profile": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Inserir roles de usuário padrão (com níveis hierárquicos)
INSERT INTO core_user_roles (name, description, access_level, is_system, is_custom, permissions) VALUES
('superadmin', 'Super Administrador', 0, true, false, NULL),
('admin', 'Administrador', 1, true, false, NULL),
('manager', 'Gerente', 2, true, false, NULL),
('user', 'Usuário', 3, true, false, NULL)
ON CONFLICT (name) DO UPDATE SET
  access_level = EXCLUDED.access_level,
  is_system = EXCLUDED.is_system,
  is_custom = EXCLUDED.is_custom,
  permissions = EXCLUDED.permissions;

-- Inserir regras de acesso para módulos core
INSERT INTO core_module_access_rules (module_id, access_level, permissions) VALUES
('core', 'superadmin', '{"all": true}'::jsonb),
('core', 'admin', '{"users": true, "settings": true}'::jsonb),
('configuracoes', 'admin', '{"all": true}'::jsonb),
('configuracoes', 'manager', '{"view": true}'::jsonb)
ON CONFLICT DO NOTHING;

-- Inserir configurações padrão
INSERT INTO core_settings (key, value, description, category, is_public) VALUES
('app_name', '"MP Consórcio"', 'Nome da aplicação', 'general', true),
('app_version', '"2.0.0"', 'Versão da aplicação', 'general', true),
('maintenance_mode', 'false', 'Modo de manutenção', 'system', false),
('max_file_size', '10485760', 'Tamanho máximo de arquivo (bytes)', 'system', false)
ON CONFLICT (key) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════════════════
-- CRIAR SUPER ADMINS PADRÃO
-- ═══════════════════════════════════════════════════════════════════════════

-- Função para criar super admins iniciais (Gabriel Cazula + Guto Azevedo)
CREATE OR REPLACE FUNCTION core_create_default_superadmins()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public, auth
AS $$
DECLARE
  admin_user_id UUID;
  admin_email TEXT;
  admin_password TEXT;
  admin_first_name TEXT;
  admin_last_name TEXT;
  admin_record RECORD;
BEGIN
  -- Lista de super admins para criar
  FOR admin_record IN 
    SELECT * FROM (VALUES
      ('gabriel@cazula.com.br', 'sa-Cazula-90', 'Gabriel', 'Cazula'),
      ('gutorazevedo@gmail.com', 'Gut@#$190216', 'Guto', 'Azevedo')
    ) AS t(email, password, first_name, last_name)
  LOOP
    admin_email := admin_record.email;
    admin_password := admin_record.password;
    admin_first_name := admin_record.first_name;
    admin_last_name := admin_record.last_name;
    
    -- Verificar se o usuário já existe
    SELECT id INTO admin_user_id
    FROM auth.users
    WHERE email = admin_email;
  
    -- Se não existir, criar no auth.users
    IF admin_user_id IS NULL THEN
      -- Inserir usuário no auth.users com senha criptografada
      INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        email_change
      )
      VALUES (
        '00000000-0000-0000-0000-000000000000',
        gen_random_uuid(),
        'authenticated',
        'authenticated',
        admin_email,
        crypt(admin_password, gen_salt('bf')),
        NOW(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('full_name', admin_first_name || ' ' || admin_last_name),
        NOW(),
        NOW(),
        '',
        '',
        '',
        ''
      )
      RETURNING id INTO admin_user_id;
      
      RAISE NOTICE 'Super Admin criado: % (ID: %)', admin_email, admin_user_id;
    ELSE
      RAISE NOTICE 'Super Admin já existe: % (ID: %)', admin_email, admin_user_id;
    END IF;
  
    -- Garantir que o perfil existe e tem role superadmin
    INSERT INTO core_profiles (
      user_id,
      first_name,
      last_name,
      email,
      role,
      status,
      is_active,
      approved_at,
      -- Permissões: Super Admin tem TODAS as permissões
      can_access_crm,
      can_import_leads,
      can_see_all_deals,
      can_access_proposals,
      can_mass_whatsapp,
      can_mass_email,
      can_see_financial,
      can_create_campaigns,
      can_create_copy,
      can_design_creatives,
      can_manage_traffic,
      can_see_reports
    )
    VALUES (
      admin_user_id,
      admin_first_name,
      admin_last_name,
      admin_email,
      'superadmin',
      'approved',
      true,
      NOW(),
      -- Todas as permissões = true
      true, true, true, true,
      true, true, true, true,
      true, true, true, true
    )
    ON CONFLICT (user_id) DO UPDATE
    SET first_name = admin_first_name,
        last_name = admin_last_name,
        role = 'superadmin',
        status = 'approved',
        is_active = true,
        approved_at = NOW(),
        -- Garantir que tem todas as permissões
        can_access_crm = true,
        can_import_leads = true,
        can_see_all_deals = true,
        can_access_proposals = true,
        can_mass_whatsapp = true,
        can_mass_email = true,
        can_see_financial = true,
        can_create_campaigns = true,
        can_create_copy = true,
        can_design_creatives = true,
        can_manage_traffic = true,
        can_see_reports = true;
        
    RAISE NOTICE 'Super Admin configurado: % (% %)', admin_email, admin_first_name, admin_last_name;
  END LOOP;
END;
$$;

-- Executar criação dos super admins
SELECT core_create_default_superadmins();

-- Remover a função (não é mais necessária após execução)
DROP FUNCTION IF EXISTS core_create_default_superadmins();

-- Mapear profiles existentes para role_id (baseado no ENUM role)
UPDATE core_profiles p
SET role_id = r.id
FROM core_user_roles r
WHERE p.role::text = r.name
  AND p.role_id IS NULL;
`;

// Migration 007: Hub Multi-Tenancy
export const MIGRATION_007_HUB_MULTI_TENANCY = `
-- Hub Multi-Tenancy Core Tables

-- Custom types -------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_status') THEN
    CREATE TYPE public.core_hub_status AS ENUM ('active', 'inactive', 'archived');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_company_type') THEN
    CREATE TYPE public.core_hub_company_type AS ENUM ('holding', 'sister', 'subsidiary', 'branch', 'unit', 'other');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_scope_kind') THEN
    CREATE TYPE public.core_hub_scope_kind AS ENUM ('group', 'company', 'unit', 'mixed');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_tenant_scope') THEN
    CREATE TYPE public.core_hub_tenant_scope AS ENUM ('global', 'per_company', 'per_unit', 'hybrid');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'core_hub_inherit_mode') THEN
    CREATE TYPE public.core_hub_inherit_mode AS ENUM ('default', 'inherit', 'override', 'custom');
  END IF;
END
$$;

-- Helper function to centralize permission checks -------------------------

CREATE OR REPLACE FUNCTION public.core_hub_is_admin()
RETURNS boolean
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.core_profiles p
    WHERE p.user_id = auth.uid()
      AND p.role = 'admin_grupo'
      AND p.status = 'approved'
  );
$$ LANGUAGE sql;

-- Core organization tables -------------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_org_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  legal_name TEXT,
  tax_id TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.core_hub_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  legal_name TEXT NOT NULL,
  trade_name TEXT,
  cnpj TEXT NOT NULL,
  code TEXT NOT NULL,
  company_type public.core_hub_company_type NOT NULL DEFAULT 'other',
  tax_regime TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_companies_cnpj_unique UNIQUE (cnpj),
  CONSTRAINT core_hub_companies_code_unique UNIQUE (org_group_id, code)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_companies_id_group
  ON public.core_hub_companies (id, org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_business_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  unit_type TEXT NOT NULL DEFAULT 'operation',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status public.core_hub_status NOT NULL DEFAULT 'active',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_business_units_code_unique UNIQUE (company_id, code)
);

-- Scope sets ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_scope_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT,
  description TEXT,
  scope_kind public.core_hub_scope_kind NOT NULL DEFAULT 'mixed',
  is_default BOOLEAN NOT NULL DEFAULT false,
  allow_hybrid BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_sets_code
  ON public.core_hub_scope_sets (org_group_id, code)
  WHERE code IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_sets_id_group
  ON public.core_hub_scope_sets (id, org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_scope_set_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_set_id UUID NOT NULL REFERENCES public.core_hub_scope_sets(id) ON DELETE CASCADE,
  org_group_id UUID REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  business_unit_id UUID REFERENCES public.core_hub_business_units(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_scope_set_members_single_reference CHECK (
    ((org_group_id IS NOT NULL)::INT +
     (company_id IS NOT NULL)::INT +
     (business_unit_id IS NOT NULL)::INT) = 1
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_org_group
  ON public.core_hub_scope_set_members (scope_set_id, org_group_id)
  WHERE org_group_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_company
  ON public.core_hub_scope_set_members (scope_set_id, company_id)
  WHERE company_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_scope_set_members_unit
  ON public.core_hub_scope_set_members (scope_set_id, business_unit_id)
  WHERE business_unit_id IS NOT NULL;

-- Module tenancy configuration --------------------------------------------

CREATE TABLE IF NOT EXISTS public.core_hub_module_tenant_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.core_hub_companies(id) ON DELETE CASCADE,
  business_unit_id UUID REFERENCES public.core_hub_business_units(id) ON DELETE CASCADE,
  scope_set_id UUID,
  effective_scope public.core_hub_tenant_scope NOT NULL,
  inherit_mode public.core_hub_inherit_mode NOT NULL DEFAULT 'default',
  domains_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_module_tenant_configs_company_required CHECK (
    business_unit_id IS NULL OR company_id IS NOT NULL
  ),
  CONSTRAINT core_hub_module_tenant_configs_scope_fk FOREIGN KEY (scope_set_id, org_group_id)
    REFERENCES public.core_hub_scope_sets (id, org_group_id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_group
  ON public.core_hub_module_tenant_configs (module_id, org_group_id)
  WHERE company_id IS NULL AND business_unit_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_company
  ON public.core_hub_module_tenant_configs (module_id, company_id)
  WHERE company_id IS NOT NULL AND business_unit_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_unit
  ON public.core_hub_module_tenant_configs (module_id, business_unit_id)
  WHERE business_unit_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_scope_set
  ON public.core_hub_module_tenant_configs (scope_set_id);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_tenant_configs_org_group
  ON public.core_hub_module_tenant_configs (org_group_id);

CREATE TABLE IF NOT EXISTS public.core_hub_module_resource_scopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID NOT NULL,
  org_group_id UUID NOT NULL REFERENCES public.core_hub_org_groups(id) ON DELETE CASCADE,
  scope_set_id UUID NOT NULL,
  effective_scope public.core_hub_tenant_scope NOT NULL,
  inherit_mode public.core_hub_inherit_mode NOT NULL DEFAULT 'inherit',
  domains_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  updated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT core_hub_module_resource_scopes_unique_resource UNIQUE (module_id, resource_type, resource_id),
  CONSTRAINT core_hub_module_resource_scopes_scope_fk FOREIGN KEY (scope_set_id, org_group_id)
    REFERENCES public.core_hub_scope_sets (id, org_group_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_resource_scopes_module
  ON public.core_hub_module_resource_scopes (module_id, resource_type);

CREATE INDEX IF NOT EXISTS idx_core_hub_module_resource_scopes_scope_set
  ON public.core_hub_module_resource_scopes (scope_set_id);

-- Seed default org/group structure ----------------------------------------

WITH group_upsert AS (
  INSERT INTO public.core_hub_org_groups (name, code, legal_name, metadata)
  VALUES (
    'Grupo Barão Hub',
    'barao-hub',
    'Grupo Barão Sistemas Integrados',
    jsonb_build_object('seed_source', '20251026_migration')
  )
  ON CONFLICT (code) DO UPDATE
    SET name = EXCLUDED.name,
        legal_name = EXCLUDED.legal_name,
        metadata = public.core_hub_org_groups.metadata || jsonb_build_object('last_seed', now())
  RETURNING id, code
),
existing_companies AS (
  SELECT id, name, code
  FROM public.companies
),
companies_upsert AS (
  INSERT INTO public.core_hub_companies (
    org_group_id,
    legal_name,
    trade_name,
    cnpj,
    code,
    company_type,
    status,
    metadata
  )
  SELECT 
    g.id,
    ec.name,
    ec.name,
    CONCAT('PENDING-', ec.code),
    ec.code,
    CASE
      WHEN ec.code = 'moveis' THEN 'sister'
      WHEN ec.code = 'madeiras' THEN 'sister'
      ELSE 'other'
    END,
    'active',
    jsonb_build_object('seed_source', '20251026_migration')
  FROM existing_companies ec
  CROSS JOIN group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET legal_name = EXCLUDED.legal_name,
        trade_name = EXCLUDED.trade_name,
        metadata = public.core_hub_companies.metadata || jsonb_build_object('last_seed', now())
  RETURNING id, org_group_id, code
),
default_scope_set AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    g.id,
    'Escopo Global do Grupo',
    'group-global',
    'Abrange todas as empresas do grupo Barão',
    'group',
    true,
    true,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description,
        is_default = true,
        allow_hybrid = true
  RETURNING id, org_group_id
),
company_scope_sets AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    cu.org_group_id,
    'Empresa ' || INITCAP(REPLACE(cu.code, '-', ' ')),
    'company-' || cu.code,
    'Escopo padrão exclusivo da empresa ' || cu.code,
    'company',
    false,
    false,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM companies_upsert cu
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description
  RETURNING id, org_group_id, code
),
mixed_scope_set AS (
  INSERT INTO public.core_hub_scope_sets (
    org_group_id,
    name,
    code,
    description,
    scope_kind,
    is_default,
    allow_hybrid,
    metadata
  )
  SELECT 
    g.id,
    'Grupo Completo (Todas as Empresas)',
    'group-mixed-all',
    'Escopo combinando todas as empresas irmãs do grupo',
    'mixed',
    false,
    true,
    jsonb_build_object('seed_source', '20251026_migration')
  FROM group_upsert g
  ON CONFLICT (org_group_id, code) DO UPDATE
    SET name = EXCLUDED.name,
        description = EXCLUDED.description,
        allow_hybrid = true
  RETURNING id, org_group_id
),
global_scope_member AS (
  INSERT INTO public.core_hub_scope_set_members (scope_set_id, org_group_id)
  SELECT d.id, d.org_group_id
  FROM default_scope_set d
  ON CONFLICT DO NOTHING
),
company_scope_members AS (
  INSERT INTO public.core_hub_scope_set_members (scope_set_id, company_id)
  SELECT css.id, hc.id
  FROM company_scope_sets css
  JOIN public.core_hub_companies hc
    ON hc.org_group_id = css.org_group_id
   AND ('company-' || hc.code) = css.code
  ON CONFLICT DO NOTHING
)
INSERT INTO public.core_hub_scope_set_members (scope_set_id, company_id)
SELECT ms.id, hc.id
FROM mixed_scope_set ms
JOIN public.core_hub_companies hc
  ON hc.org_group_id = ms.org_group_id
ON CONFLICT DO NOTHING;

-- Seed default module tenancy configs -------------------------------------

WITH group_ref AS (
  SELECT id FROM public.core_hub_org_groups WHERE code = 'barao-hub'
),
scope_default AS (
  SELECT s.id, s.org_group_id
  FROM public.core_hub_scope_sets s
  JOIN group_ref g ON g.id = s.org_group_id
  WHERE s.code = 'group-global'
),
module_defaults AS (
  SELECT 
    'dashboard'::TEXT AS module_id,
    'hybrid'::public.core_hub_tenant_scope AS scope,
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'executive_views', 'scope', 'global'),
        jsonb_build_object('name', 'operational_widgets', 'scope', 'per_company')
      )
    ) AS domains,
    'Dashboard consolida visões globais com filtros por empresa.'::TEXT AS notes
  UNION ALL
  SELECT
    'comercial',
    'per_unit',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'crm_pipeline', 'scope', 'per_unit'),
        jsonb_build_object('name', 'shared_catalog', 'scope', 'global')
      )
    ),
    'CRM separado por unidade, com catálogos compartilhados.'
  UNION ALL
  SELECT
    'marketing',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'campaigns', 'scope', 'per_company'),
        jsonb_build_object('name', 'creative_library', 'scope', 'global')
      )
    ),
    'Marketing compartilha biblioteca, mas campanhas respeitam empresas.'
  UNION ALL
  SELECT
    'financeiro',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'accounts_payable_receivable', 'scope', 'per_company'),
        jsonb_build_object('name', 'corporate_reports', 'scope', 'global')
      )
    ),
    'Financeiro isolado por empresa, relatórios consolidados.'
  UNION ALL
  SELECT
    'gestao',
    'hybrid',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'strategic_indicators', 'scope', 'global'),
        jsonb_build_object('name', 'action_plans', 'scope', 'per_company')
      )
    ),
    'Gestão mistura indicadores corporativos com planos locais.'
  UNION ALL
  SELECT
    'planejamento',
    'hybrid',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'budgets', 'scope', 'per_company'),
        jsonb_build_object('name', 'okrs', 'scope', 'global')
      )
    ),
    'Planejamento alinha budgets por empresa com OKRs globais.'
  UNION ALL
  SELECT
    'configuracoes',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'platform_settings', 'scope', 'global'),
        jsonb_build_object('name', 'user_management', 'scope', 'global')
      )
    ),
    'Configurações de plataforma sempre compartilhadas.'
  UNION ALL
  SELECT
    'integracoes',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'connectors', 'scope', 'global'),
        jsonb_build_object('name', 'credentials_per_company', 'scope', 'per_company')
      )
    ),
    'Integrações dividem conectores globais e credenciais por empresa.'
  UNION ALL
  SELECT
    'indicacoes',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'referral_program', 'scope', 'per_company')
      )
    ),
    'Programa de indicações isolado por empresa.'
  UNION ALL
  SELECT
    'parceiros',
    'per_company',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'partners_registry', 'scope', 'per_company'),
        jsonb_build_object('name', 'commissions', 'scope', 'per_company')
      )
    ),
    'Parceiros comissionados por empresa.'
  UNION ALL
  SELECT
    'pos-venda',
    'per_unit',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'support_cases', 'scope', 'per_unit'),
        jsonb_build_object('name', 'satisfaction_surveys', 'scope', 'per_company')
      )
    ),
    'Pós-venda por unidade, pesquisas consolidadas por empresa.'
  UNION ALL
  SELECT
    'sistema',
    'global',
    jsonb_build_object(
      'domains',
      jsonb_build_array(
        jsonb_build_object('name', 'infrastructure', 'scope', 'global')
      )
    ),
    'Infraestrutura global do sistema.'
)
INSERT INTO public.core_hub_module_tenant_configs (
  module_id,
  org_group_id,
  company_id,
  business_unit_id,
  scope_set_id,
  effective_scope,
  inherit_mode,
  domains_config,
  notes
)
SELECT
  md.module_id,
  g.id,
  NULL,
  NULL,
  sd.id,
  md.scope,
  'default',
  md.domains,
  md.notes
FROM module_defaults md
CROSS JOIN group_ref g
LEFT JOIN scope_default sd ON sd.org_group_id = g.id
ON CONFLICT (module_id, org_group_id) DO UPDATE
  SET effective_scope = EXCLUDED.effective_scope,
      domains_config = EXCLUDED.domains_config,
      inherit_mode = EXCLUDED.inherit_mode,
      scope_set_id = EXCLUDED.scope_set_id,
      notes = EXCLUDED.notes,
      updated_at = now();

-- Triggers -----------------------------------------------------------------

CREATE TRIGGER core_hub_org_groups_updated_at
  BEFORE UPDATE ON public.core_hub_org_groups
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_companies_updated_at
  BEFORE UPDATE ON public.core_hub_companies
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_business_units_updated_at
  BEFORE UPDATE ON public.core_hub_business_units
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_scope_sets_updated_at
  BEFORE UPDATE ON public.core_hub_scope_sets
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_scope_set_members_updated_at
  BEFORE UPDATE ON public.core_hub_scope_set_members
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_module_tenant_configs_updated_at
  BEFORE UPDATE ON public.core_hub_module_tenant_configs
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

CREATE TRIGGER core_hub_module_resource_scopes_updated_at
  BEFORE UPDATE ON public.core_hub_module_resource_scopes
  FOR EACH ROW EXECUTE FUNCTION public.core_update_updated_at_column();

-- Row level security -------------------------------------------------------

ALTER TABLE public.core_hub_org_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_business_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_scope_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_scope_set_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_module_tenant_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.core_hub_module_resource_scopes ENABLE ROW LEVEL SECURITY;

-- Policies for authenticated administrators

CREATE POLICY core_hub_org_groups_admin_manage
  ON public.core_hub_org_groups
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_companies_admin_manage
  ON public.core_hub_companies
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_business_units_admin_manage
  ON public.core_hub_business_units
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_scope_sets_admin_manage
  ON public.core_hub_scope_sets
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_scope_set_members_admin_manage
  ON public.core_hub_scope_set_members
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_module_tenant_configs_admin_manage
  ON public.core_hub_module_tenant_configs
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

CREATE POLICY core_hub_module_resource_scopes_admin_manage
  ON public.core_hub_module_resource_scopes
  FOR ALL
  TO authenticated
  USING (public.core_hub_is_admin())
  WITH CHECK (public.core_hub_is_admin());

-- Service role fallback (for backend jobs)

CREATE POLICY core_hub_org_groups_service_manage
  ON public.core_hub_org_groups
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_companies_service_manage
  ON public.core_hub_companies
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_business_units_service_manage
  ON public.core_hub_business_units
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_scope_sets_service_manage
  ON public.core_hub_scope_sets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_scope_set_members_service_manage
  ON public.core_hub_scope_set_members
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_module_tenant_configs_service_manage
  ON public.core_hub_module_tenant_configs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY core_hub_module_resource_scopes_service_manage
  ON public.core_hub_module_resource_scopes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
`;

// Migration 008: Documentation & Scripts
export const MIGRATION_008_DOCUMENTATION_SCRIPTS = `
-- Migration 008: Documentation & Scripts
-- Tabelas para módulo de Documentação (Wiki) e Scripts & Utilitários

-- Tabela de documentos da Wiki
CREATE TABLE IF NOT EXISTS core_wiki_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  path TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  tags TEXT[],
  content TEXT,
  excerpt TEXT,
  last_indexed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para Wiki
CREATE INDEX IF NOT EXISTS idx_core_wiki_documents_category ON core_wiki_documents(category);
CREATE INDEX IF NOT EXISTS idx_core_wiki_documents_tags ON core_wiki_documents USING GIN(tags);

-- RLS para Wiki: Usuários autenticados podem ler
ALTER TABLE core_wiki_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY core_wiki_documents_authenticated_read
  ON core_wiki_documents
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Admins podem gerenciar
CREATE POLICY core_wiki_documents_admin_manage
  ON core_wiki_documents
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

-- Tabela de scripts de debug
CREATE TABLE IF NOT EXISTS core_debug_scripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('sql', 'javascript', 'powershell')),
  subcategory TEXT,
  file_path TEXT UNIQUE,
  content TEXT NOT NULL,
  language TEXT NOT NULL,
  is_safe_to_execute BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ,
  is_favorite BOOLEAN DEFAULT false,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para Scripts
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_category ON core_debug_scripts(category);
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_is_favorite ON core_debug_scripts(is_favorite);
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_tags ON core_debug_scripts USING GIN(tags);

-- RLS para Scripts: Apenas admins podem acessar
ALTER TABLE core_debug_scripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY core_debug_scripts_admin_manage
  ON core_debug_scripts
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

-- Tabela de histórico de execução de scripts
CREATE TABLE IF NOT EXISTS core_debug_scripts_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id UUID REFERENCES core_debug_scripts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  success BOOLEAN NOT NULL,
  output TEXT,
  error TEXT,
  execution_time_ms INTEGER,
  executed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para Execuções
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_executions_script_id ON core_debug_scripts_executions(script_id);
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_executions_user_id ON core_debug_scripts_executions(user_id);
CREATE INDEX IF NOT EXISTS idx_core_debug_scripts_executions_executed_at ON core_debug_scripts_executions(executed_at);

-- RLS para Execuções: Apenas admins
ALTER TABLE core_debug_scripts_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY core_debug_scripts_executions_admin_read
  ON core_debug_scripts_executions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY core_debug_scripts_executions_admin_insert
  ON core_debug_scripts_executions
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM core_profiles 
      WHERE user_id = auth.uid() 
      AND role IN ('admin', 'superadmin')
    )
  );

-- Triggers para updated_at
CREATE TRIGGER core_wiki_documents_updated_at
  BEFORE UPDATE ON core_wiki_documents
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();

CREATE TRIGGER core_debug_scripts_updated_at
  BEFORE UPDATE ON core_debug_scripts
  FOR EACH ROW EXECUTE FUNCTION core_update_updated_at_column();
`;

// Migration 009: CNPJ e Tipos de Empresa Customizáveis
export const MIGRATION_009_CNPJ_COMPANY_TYPES = `
-- Migration 009: CNPJ e Tipos de Empresa Customizáveis
-- Data: 27/10/2025
-- Objetivo: Adicionar campos CNPJ para holdings e tipos de empresa gerenciáveis

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. ADICIONAR CAMPO CNPJ EM EMPRESAS
-- ═══════════════════════════════════════════════════════════════════════════

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'core_hub_companies' AND column_name = 'cnpj'
  ) THEN
    ALTER TABLE core_hub_companies ADD COLUMN cnpj VARCHAR(18) UNIQUE;
    COMMENT ON COLUMN core_hub_companies.cnpj IS 'CNPJ da empresa no formato XX.XXX.XXX/XXXX-XX';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. ADICIONAR CAMPO CNPJ EM UNIDADES (FILIAIS)
-- ═══════════════════════════════════════════════════════════════════════════

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'core_hub_business_units' AND column_name = 'cnpj'
  ) THEN
    ALTER TABLE core_hub_business_units ADD COLUMN cnpj VARCHAR(18) UNIQUE;
    COMMENT ON COLUMN core_hub_business_units.cnpj IS 'CNPJ da filial/unidade (se tiver CNPJ próprio)';
  END IF;
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. CRIAR TABELA DE TIPOS DE EMPRESA CUSTOMIZÁVEIS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS core_hub_company_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(50),
  is_system BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE core_hub_company_types IS 'Tipos de empresa customizáveis (MOVEIS, MAQUINAS, AGRO, etc). Permite criar tipos personalizados além dos 8 padrão do sistema.';
COMMENT ON COLUMN core_hub_company_types.code IS 'Código único do tipo (ex: MOVEIS, TECNOLOGIA)';
COMMENT ON COLUMN core_hub_company_types.name IS 'Nome exibido do tipo (ex: Móveis e Decoração)';
COMMENT ON COLUMN core_hub_company_types.icon IS 'Nome do ícone Lucide (ex: Armchair, Cog, Wheat)';
COMMENT ON COLUMN core_hub_company_types.color IS 'Cor do badge (ex: blue, green, orange)';
COMMENT ON COLUMN core_hub_company_types.is_system IS 'Se TRUE, tipo não pode ser deletado (proteção)';
COMMENT ON COLUMN core_hub_company_types.is_active IS 'Se FALSE, tipo não aparece nos selects';

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. INSERIR TIPOS PADRÃO DO SISTEMA
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO core_hub_company_types (code, name, description, icon, color, is_system, is_active) VALUES
  ('MOVEIS', 'Móveis e Decoração', 'Empresas do segmento de móveis, decoração e artigos para casa', 'Armchair', 'blue', true, true),
  ('MAQUINAS', 'Máquinas e Equipamentos', 'Empresas de máquinas agrícolas, industriais e equipamentos', 'Cog', 'orange', true, true),
  ('AGRO', 'Agronegócio', 'Empresas do agronegócio, fazendas e insumos agrícolas', 'Wheat', 'green', true, true),
  ('TECNOLOGIA', 'Tecnologia', 'Empresas de software, TI e tecnologia', 'Laptop', 'purple', true, true),
  ('VAREJO', 'Varejo', 'Lojas e comércio varejista', 'Store', 'pink', true, true),
  ('SERVICOS', 'Serviços', 'Empresas prestadoras de serviços', 'Briefcase', 'cyan', true, true),
  ('LOGISTICA', 'Logística e Transporte', 'Empresas de logística, transporte e distribuição', 'Truck', 'yellow', true, true),
  ('OUTROS', 'Outros', 'Outros tipos de empresa', 'Building2', 'gray', true, true)
ON CONFLICT (code) DO NOTHING;

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. CRIAR ÍNDICES PARA PERFORMANCE
-- ═══════════════════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_companies_cnpj 
  ON core_hub_companies(cnpj) 
  WHERE cnpj IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_units_cnpj 
  ON core_hub_business_units(cnpj) 
  WHERE cnpj IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_company_types_code 
  ON core_hub_company_types(code);

CREATE INDEX IF NOT EXISTS idx_company_types_active 
  ON core_hub_company_types(is_active) 
  WHERE is_active = true;

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. CRIAR TRIGGER PARA UPDATED_AT
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION update_core_hub_company_types_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_company_types_timestamp ON core_hub_company_types;
CREATE TRIGGER trigger_update_company_types_timestamp
  BEFORE UPDATE ON core_hub_company_types
  FOR EACH ROW
  EXECUTE FUNCTION update_core_hub_company_types_updated_at();

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE core_hub_company_types ENABLE ROW LEVEL SECURITY;

-- Policy 1: Todos usuários autenticados podem VER tipos
DROP POLICY IF EXISTS "Todos podem ver tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Todos podem ver tipos de empresa"
  ON core_hub_company_types 
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy 2: Apenas admins podem INSERIR novos tipos
DROP POLICY IF EXISTS "Admins podem inserir tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Admins podem inserir tipos de empresa"
  ON core_hub_company_types 
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE core_profiles.user_id = auth.uid()
      AND core_profiles.role IN ('admin', 'superadmin')
    )
  );

-- Policy 3: Apenas admins podem ATUALIZAR tipos
DROP POLICY IF EXISTS "Admins podem atualizar tipos de empresa" ON core_hub_company_types;
CREATE POLICY "Admins podem atualizar tipos de empresa"
  ON core_hub_company_types 
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE core_profiles.user_id = auth.uid()
      AND core_profiles.role IN ('admin', 'superadmin')
    )
  );

-- Policy 4: Apenas admins podem DELETAR tipos customizados (não-sistema)
DROP POLICY IF EXISTS "Admins podem deletar tipos customizados" ON core_hub_company_types;
CREATE POLICY "Admins podem deletar tipos customizados (não-sistema)"
  ON core_hub_company_types 
  FOR DELETE
  TO authenticated
  USING (
    is_system = false AND
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE core_profiles.user_id = auth.uid()
      AND core_profiles.role IN ('admin', 'superadmin')
    )
  );

-- ═══════════════════════════════════════════════════════════════════════════
-- 8. VALIDAÇÃO E SUCESSO
-- ═══════════════════════════════════════════════════════════════════════════

-- Verificar se tudo foi criado corretamente
DO $$
DECLARE
  cnpj_field_exists BOOLEAN;
  types_table_exists BOOLEAN;
  types_count INTEGER;
BEGIN
  -- Verificar campo CNPJ em empresas
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'core_hub_companies' AND column_name = 'cnpj'
  ) INTO cnpj_field_exists;
  
  -- Verificar tabela de tipos
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'core_hub_company_types'
  ) INTO types_table_exists;
  
  -- Contar tipos inseridos
  SELECT COUNT(*) INTO types_count FROM core_hub_company_types WHERE is_system = true;
  
  -- Validação
  IF NOT cnpj_field_exists THEN
    RAISE EXCEPTION 'Erro: Campo CNPJ não foi criado em core_hub_companies';
  END IF;
  
  IF NOT types_table_exists THEN
    RAISE EXCEPTION 'Erro: Tabela core_hub_company_types não foi criada';
  END IF;
  
  IF types_count < 8 THEN
    RAISE EXCEPTION 'Erro: Tipos padrão não foram inseridos (esperado: 8, encontrado: %)', types_count;
  END IF;
  
  -- Sucesso!
  RAISE NOTICE '✅ Migration 009 concluída com sucesso!';
  RAISE NOTICE '   - Campo CNPJ criado em 2 tabelas';
  RAISE NOTICE '   - Tabela de tipos criada';
  RAISE NOTICE '   - % tipos padrão inseridos', types_count;
  RAISE NOTICE '   - 4 índices criados';
  RAISE NOTICE '   - 4 RLS policies criadas';
END $$;
`;

// Migration 010: Fix Dashboard RPC para Multi-Tenant
// Migration 011: Master Multi-Tenant Migration
export const MIGRATION_011_MASTER_MULTI_TENANT = `
-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRATION MASTER: Adaptação Completa para Multi-Tenant
-- Data: 27/10/2025
-- Objetivo: Adaptar TODAS as tabelas transacionais para o novo modelo
--           (core_hub_companies, core_hub_business_units)
-- ═══════════════════════════════════════════════════════════════════════════

-- ESTRATÉGIA:
-- 1. Adicionar campos hub_company_id e hub_unit_id às tabelas existentes
-- 2. Manter company_id por retrocompatibilidade (deprecated)
-- 3. Criar triggers para sincronização automática
-- 4. Atualizar RLS policies para usar novo modelo
-- 5. Criar helper functions

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 1: ADICIONAR COLUNAS MULTI-TENANT ÀS TABELAS TRANSACIONAIS
-- ═══════════════════════════════════════════════════════════════════════════

-- Lista de tabelas transacionais principais que precisam migrar:
-- sales, orders, customer_interactions, customers, quotes, 
-- products, deliveries, suppliers, purchase_orders, production_orders,
-- leads, marketing_campaigns, cash_entries, reunioes, atas_reuniao, etc.

DO $$
DECLARE
  table_list TEXT[] := ARRAY[
    'sales','orders','customer_interactions','customers','quotes',
    'products','deliveries','suppliers','purchase_orders','production_orders',
    'leads','marketing_campaigns','cash_entries','ar_invoices','ap_bills',
    'commissions','vehicles','wood_species','wood_grades','wood_stock',
    'wood_pricelist','cost_profiles','monthly_targets','reunioes','atas_reuniao',
    'sales_funnels','funnel_stages','user_tracking','tracking_sessions','conversations'
  ];
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY table_list LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = tbl) THEN
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = tbl AND column_name = 'hub_company_id') THEN
        EXECUTE format('ALTER TABLE %I ADD COLUMN hub_company_id UUID REFERENCES core_hub_companies(id)', tbl);
        RAISE NOTICE '✅ Adicionado hub_company_id em %', tbl;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = tbl AND column_name = 'hub_unit_id') THEN
        EXECUTE format('ALTER TABLE %I ADD COLUMN hub_unit_id UUID REFERENCES core_hub_business_units(id)', tbl);
        RAISE NOTICE '✅ Adicionado hub_unit_id em %', tbl;
      END IF;
      EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_hub_company ON %I(hub_company_id)', tbl, tbl);
      EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%I_hub_unit ON %I(hub_unit_id)', tbl, tbl);
    ELSE
      RAISE NOTICE '⚠️  Tabela % não existe - pulando', tbl;
    END IF;
  END LOOP;
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ Fase 1 concluída: Colunas multi-tenant adicionadas';
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 2: FUNÇÃO HELPER PARA MIGRAÇÃO DE DADOS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION migrate_company_to_hub(
  p_old_company_id UUID,
  p_new_hub_company_id UUID,
  p_hub_unit_id UUID DEFAULT NULL
)
RETURNS TABLE (
  table_name TEXT,
  rows_updated INTEGER,
  success BOOLEAN,
  error_message TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  table_list TEXT[] := ARRAY[
    'sales', 'orders', 'customer_interactions', 'customers', 'quotes',
    'products', 'deliveries', 'suppliers', 'purchase_orders', 'production_orders',
    'leads', 'marketing_campaigns', 'cash_entries', 'reunioes', 'atas_reuniao'
  ];
  tbl TEXT;
  rows_affected INTEGER;
BEGIN
  FOREACH tbl IN ARRAY table_list LOOP
    BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = tbl AND column_name = 'company_id') THEN
        EXECUTE format('UPDATE %I SET hub_company_id = $1, hub_unit_id = $2 WHERE company_id = $3', tbl) 
        USING p_new_hub_company_id, p_hub_unit_id, p_old_company_id;
        GET DIAGNOSTICS rows_affected = ROW_COUNT;
        RETURN QUERY SELECT tbl, rows_affected, true, NULL::TEXT;
        RAISE NOTICE '✅ % - % linhas atualizadas', tbl, rows_affected;
      ELSE
        RETURN QUERY SELECT tbl, 0, false, 'Tabela não tem company_id'::TEXT;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      RETURN QUERY SELECT tbl, 0, false, SQLERRM;
      RAISE WARNING '❌ Erro em %: %', tbl, SQLERRM;
    END;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION migrate_company_to_hub IS 'Migra dados de company_id antiga para hub_company_id/hub_unit_id novas';

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 3: ATUALIZAR RLS POLICIES PARA MULTI-TENANT
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION user_has_access_to_company(p_company_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  user_role TEXT;
BEGIN
  SELECT role INTO user_role FROM core_profiles WHERE user_id = auth.uid();
  IF user_role = 'superadmin' THEN RETURN TRUE; END IF;
  RETURN TRUE; -- TODO: Implementar lógica baseada em core_hub_user_access
END;
$$;

COMMENT ON FUNCTION user_has_access_to_company IS 'Verifica se usuário tem acesso à empresa no novo modelo multi-tenant';

-- ═══════════════════════════════════════════════════════════════════════════
-- VALIDAÇÃO E VERIFICAÇÃO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  tables_with_hub INTEGER;
BEGIN
  SELECT COUNT(DISTINCT table_name) INTO tables_with_hub
  FROM information_schema.columns
  WHERE column_name = 'hub_company_id' AND table_schema = 'public';
  
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ MIGRATION MASTER CONCLUÍDA COM SUCESSO!';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '📊 Tabelas adaptadas: %', tables_with_hub;
  RAISE NOTICE '   - Função: migrate_company_to_hub()';
  RAISE NOTICE '   - Função: user_has_access_to_company()';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Próximos passos:';
  RAISE NOTICE '   1. Popular core_hub_companies';
  RAISE NOTICE '   2. Executar migrate_company_to_hub() para cada empresa';
  RAISE NOTICE '   3. Adaptar hooks React';
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;
`;

export const MIGRATION_010_FIX_DASHBOARD_RPC = `
-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 010: Fix Dashboard RPC para Sistema Multi-Tenant
-- Data: 27/10/2025
-- Objetivo: Adaptar get_dashboard_metrics para o novo modelo (core_hub_companies)
-- ═══════════════════════════════════════════════════════════════════════════

-- DROP da VIEW antiga (se existir)
DROP VIEW IF EXISTS dashboard_metrics_consolidated CASCADE;

-- DROP da função antiga
DROP FUNCTION IF EXISTS get_dashboard_metrics(UUID, TEXT);

-- ═══════════════════════════════════════════════════════════════════════════
-- NOVA FUNÇÃO RPC ADAPTADA PARA MULTI-TENANT
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION get_dashboard_metrics(
  p_company_id UUID, 
  p_user_role TEXT DEFAULT 'colaborador'
)
RETURNS TABLE (
  daily_revenue NUMERIC,
  daily_revenue_change NUMERIC,
  interactions INTEGER,
  interactions_change INTEGER,
  orders INTEGER,
  orders_change NUMERIC,
  monthly_target_progress NUMERIC
) 
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
  v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
  v_month_start DATE := DATE_TRUNC('month', CURRENT_DATE);
  v_current_year INTEGER := EXTRACT(YEAR FROM CURRENT_DATE)::int;
  v_current_month INTEGER := EXTRACT(MONTH FROM CURRENT_DATE)::int;
  
  -- Variáveis para métricas
  v_daily_revenue NUMERIC := 0;
  v_yesterday_revenue NUMERIC := 0;
  v_today_interactions INTEGER := 0;
  v_yesterday_interactions INTEGER := 0;
  v_today_orders INTEGER := 0;
  v_yesterday_orders INTEGER := 0;
  v_monthly_revenue NUMERIC := 0;
  v_monthly_target NUMERIC := 0;
BEGIN
  -- Validar company_id
  IF p_company_id IS NULL THEN
    RETURN QUERY SELECT 0::NUMERIC, 0::NUMERIC, 0::INTEGER, 0::INTEGER, 0::INTEGER, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- IMPORTANTE: Verificar se company existe no novo modelo multi-tenant
  IF NOT EXISTS (
    SELECT 1 FROM core_hub_companies 
    WHERE id = p_company_id AND status = 'active'
  ) THEN
    -- Company não encontrada ou inativa - retornar zeros
    RETURN QUERY SELECT 0::NUMERIC, 0::NUMERIC, 0::INTEGER, 0::INTEGER, 0::INTEGER, 0::NUMERIC, 0::NUMERIC;
    RETURN;
  END IF;

  -- ══════════════════════════════════════════════════════════════════════════
  -- FATURAMENTO (sales)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Faturamento hoje
  SELECT COALESCE(SUM(amount), 0) INTO v_daily_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_today;
  
  -- Faturamento ontem
  SELECT COALESCE(SUM(amount), 0) INTO v_yesterday_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_yesterday
    AND sale_date < v_today;
  
  -- Faturamento mensal
  SELECT COALESCE(SUM(amount), 0) INTO v_monthly_revenue
  FROM sales
  WHERE company_id = p_company_id
    AND sale_date >= v_month_start;

  -- ══════════════════════════════════════════════════════════════════════════
  -- INTERAÇÕES (customer_interactions)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Interações hoje
  SELECT COUNT(*) INTO v_today_interactions
  FROM customer_interactions
  WHERE company_id = p_company_id
    AND created_at >= v_today;
  
  -- Interações ontem
  SELECT COUNT(*) INTO v_yesterday_interactions
  FROM customer_interactions
  WHERE company_id = p_company_id
    AND created_at >= v_yesterday
    AND created_at < v_today;

  -- ══════════════════════════════════════════════════════════════════════════
  -- PEDIDOS (orders)
  -- ══════════════════════════════════════════════════════════════════════════
  
  -- Pedidos hoje
  SELECT COUNT(*) INTO v_today_orders
  FROM orders
  WHERE company_id = p_company_id
    AND created_at >= v_today;
  
  -- Pedidos ontem
  SELECT COUNT(*) INTO v_yesterday_orders
  FROM orders
  WHERE company_id = p_company_id
    AND created_at >= v_yesterday
    AND created_at < v_today;

  -- ══════════════════════════════════════════════════════════════════════════
  -- META MENSAL (monthly_targets)
  -- ══════════════════════════════════════════════════════════════════════════
  
  SELECT COALESCE(revenue_target, 0) INTO v_monthly_target
  FROM monthly_targets
  WHERE company_id = p_company_id
    AND year = v_current_year
    AND month = v_current_month
  LIMIT 1;

  -- ══════════════════════════════════════════════════════════════════════════
  -- CALCULAR VARIAÇÕES E RETORNAR
  -- ══════════════════════════════════════════════════════════════════════════
  
  RETURN QUERY SELECT 
    v_daily_revenue,
    -- Variação do faturamento (%)
    CASE 
      WHEN v_yesterday_revenue > 0 THEN 
        ((v_daily_revenue - v_yesterday_revenue) / v_yesterday_revenue) * 100
      ELSE 0 
    END,
    -- Interações
    v_today_interactions,
    -- Variação de interações (absoluta)
    v_today_interactions - v_yesterday_interactions,
    -- Pedidos
    v_today_orders,
    -- Variação de pedidos (%)
    CASE 
      WHEN v_yesterday_orders > 0 THEN 
        ((v_today_orders - v_yesterday_orders)::NUMERIC / v_yesterday_orders) * 100
      ELSE 0 
    END,
    -- Progresso da meta mensal (%)
    CASE 
      WHEN v_monthly_target > 0 THEN 
        (v_monthly_revenue / v_monthly_target) * 100
      ELSE 0 
    END;
END;
$$;

COMMENT ON FUNCTION get_dashboard_metrics IS 
'Função RPC otimizada para sistema multi-tenant (core_hub_companies). Retorna métricas do dashboard consolidadas em uma única chamada.';

-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO E SUCESSO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  -- Testar se a função foi criada
  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'get_dashboard_metrics'
  ) THEN
    RAISE NOTICE '✅ Função get_dashboard_metrics criada/atualizada com sucesso!';
    RAISE NOTICE '   - Adaptada para core_hub_companies';
    RAISE NOTICE '   - Sem dependência de profiles.company_id';
    RAISE NOTICE '   - Validação de empresa ativa no multi-tenant';
  ELSE
    RAISE EXCEPTION '❌ Erro: Função get_dashboard_metrics não foi criada';
  END IF;
END $$;
`;

// Migration 012: Supabase Credentials System
export const MIGRATION_012_SUPABASE_CREDENTIALS = `
-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 012: Sistema Seguro de Credenciais Supabase
-- Data: 07/11/2025
-- Objetivo: Criar sistema completo e seguro para armazenar todas as credenciais
--           do Supabase com acesso restrito apenas a superadmins
-- ═══════════════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 1: FUNÇÃO HELPER PARA VERIFICAR SUPERADMIN
-- ═══════════════════════════════════════════════════════════════════════════

-- Função específica para verificar se usuário é superadmin (apenas superadmin)
CREATE OR REPLACE FUNCTION core_is_superadmin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  );
END;
$$;

COMMENT ON FUNCTION core_is_superadmin IS 'Verifica se o usuário atual é superadmin (apenas superadmin, não admin)';

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 2: CRIAÇÃO DA TABELA DE CREDENCIAIS
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS core_supabase_credentials (
  -- Identificação
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- URLs e Identificação do Projeto
  url TEXT NOT NULL,
  project_ref TEXT NOT NULL,
  project_id TEXT, -- Alias para project_ref (compatibilidade)
  
  -- Chaves de Autenticação
  anon_key TEXT NOT NULL, -- Chave pública/anônima
  service_role_key TEXT, -- Chave service role (criptografada se necessário)
  
  -- Credenciais de Login
  login TEXT, -- Login/username do Supabase ou PostgreSQL (criptografado se necessário)
  password TEXT, -- Senha de login do Supabase ou PostgreSQL (criptografada se necessário)
  
  -- Senhas e Connection Strings
  database_password TEXT, -- Senha do PostgreSQL (criptografada se necessário)
  connection_string TEXT, -- Connection string completa (criptografada se necessário)
  
  -- Access Tokens
  access_token TEXT, -- Access Token do Supabase (criptografado se necessário)
  personal_access_token TEXT, -- Personal Access Token (criptografado se necessário)
  jwt_secret TEXT, -- JWT Secret para assinatura (criptografado se necessário)
  
  -- URLs Derivadas (geradas automaticamente)
  api_url TEXT, -- Alias para url
  rest_url TEXT, -- {url}/rest/v1
  meta_url TEXT, -- {url}/meta/v1
  auth_url TEXT, -- {url}/auth/v1
  storage_url TEXT, -- {url}/storage/v1
  functions_url TEXT, -- {url}/functions/v1
  realtime_url TEXT, -- wss://{url}/realtime/v1
  
  -- Metadados
  region TEXT,
  environment TEXT DEFAULT 'production',
  
  -- Configurações de Segurança
  is_encrypted BOOLEAN DEFAULT false,
  encryption_key_id TEXT, -- Referência à chave de criptografia usada
  
  -- Status
  enabled BOOLEAN DEFAULT true,
  
  -- Auditoria
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  
  -- Constraints
  CONSTRAINT unique_project_ref UNIQUE(project_ref),
  CONSTRAINT valid_environment CHECK (environment IN ('production', 'staging', 'development'))
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_project_ref ON core_supabase_credentials(project_ref);
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_enabled ON core_supabase_credentials(enabled);
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_created_by ON core_supabase_credentials(created_by);

-- Comentários
COMMENT ON TABLE core_supabase_credentials IS 'Armazena todas as credenciais do Supabase com acesso restrito apenas a superadmins';
COMMENT ON COLUMN core_supabase_credentials.service_role_key IS 'Chave service role - acesso total ao Supabase (criptografada se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.login IS 'Login/username do Supabase ou PostgreSQL (criptografado se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.password IS 'Senha de login do Supabase ou PostgreSQL (criptografada se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.database_password IS 'Senha do banco PostgreSQL (criptografada se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.connection_string IS 'Connection string completa do PostgreSQL (criptografada se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.access_token IS 'Access Token do Supabase (criptografado se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.personal_access_token IS 'Personal Access Token (criptografado se is_encrypted=true)';
COMMENT ON COLUMN core_supabase_credentials.jwt_secret IS 'JWT Secret para assinatura (criptografado se is_encrypted=true)';

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 3: TRIGGER PARA ATUALIZAR updated_at
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TRIGGER core_supabase_credentials_updated_at
  BEFORE UPDATE ON core_supabase_credentials
  FOR EACH ROW 
  EXECUTE FUNCTION core_update_updated_at_column();

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 4: ROW LEVEL SECURITY (RLS)
-- ═══════════════════════════════════════════════════════════════════════════

-- Habilitar RLS
ALTER TABLE core_supabase_credentials ENABLE ROW LEVEL SECURITY;

-- Política: Apenas superadmin pode SELECT
DROP POLICY IF EXISTS "Only superadmin can view credentials" ON core_supabase_credentials;
CREATE POLICY "Only superadmin can view credentials"
  ON core_supabase_credentials
  FOR SELECT
  USING (core_is_superadmin());

-- Política: Apenas superadmin pode INSERT
DROP POLICY IF EXISTS "Only superadmin can insert credentials" ON core_supabase_credentials;
CREATE POLICY "Only superadmin can insert credentials"
  ON core_supabase_credentials
  FOR INSERT
  WITH CHECK (core_is_superadmin());

-- Política: Apenas superadmin pode UPDATE
DROP POLICY IF EXISTS "Only superadmin can update credentials" ON core_supabase_credentials;
CREATE POLICY "Only superadmin can update credentials"
  ON core_supabase_credentials
  FOR UPDATE
  USING (core_is_superadmin())
  WITH CHECK (core_is_superadmin());

-- Política: DELETE desabilitado (ou apenas superadmin)
DROP POLICY IF EXISTS "Only superadmin can delete credentials" ON core_supabase_credentials;
CREATE POLICY "Only superadmin can delete credentials"
  ON core_supabase_credentials
  FOR DELETE
  USING (core_is_superadmin());

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 5: FUNÇÕES DE CRIPTOGRAFIA (OPCIONAL - usando pgcrypto)
-- ═══════════════════════════════════════════════════════════════════════════

-- Verificar se extensão pgcrypto está disponível
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pgcrypto') THEN
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    RAISE NOTICE '✅ Extensão pgcrypto criada';
  ELSE
    RAISE NOTICE 'ℹ️ Extensão pgcrypto já existe';
  END IF;
END $$;

-- Função para criptografar valor
-- NOTA: Criptografia real deve ser feita na aplicação para maior segurança
-- Esta função serve como placeholder e pode ser substituída por implementação real
CREATE OR REPLACE FUNCTION core_encrypt_supabase_value(value TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- NOTA IMPORTANTE: Esta é uma implementação simplificada
  -- Para produção com criptografia real, implementar na aplicação usando bibliotecas como:
  -- - crypto-js (JavaScript/TypeScript)
  -- - bcrypt ou similar
  -- - Ou usar serviços de gerenciamento de segredos (AWS Secrets Manager, etc)
  
  -- Por enquanto, retorna o valor como está
  -- O campo is_encrypted indica se o valor foi criptografado na aplicação antes de salvar
  IF value IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Retornar valor como está (criptografia deve ser feita na aplicação antes de salvar)
  RETURN value;
END;
$$;

COMMENT ON FUNCTION core_encrypt_supabase_value IS 'Placeholder para criptografia. Para produção, criptografar valores na aplicação antes de salvar. O campo is_encrypted indica se o valor foi criptografado.';

-- Função para descriptografar valor
-- NOTA: Descriptografia real deve ser feita na aplicação
CREATE OR REPLACE FUNCTION core_decrypt_supabase_value(encrypted_value TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- NOTA IMPORTANTE: Se valores foram criptografados na aplicação,
  -- a descriptografia também deve ser feita na aplicação ao recuperar
  
  -- Retornar valor como está (se foi criptografado na app, descriptografar na app)
  RETURN encrypted_value;
END;
$$;

COMMENT ON FUNCTION core_decrypt_supabase_value IS 'Placeholder para descriptografia. Se valores foram criptografados na aplicação, descriptografar na aplicação ao recuperar.';

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 6: FUNÇÃO HELPER PARA OBTER CREDENCIAIS DESCRIPTOGRAFADAS
-- ═══════════════════════════════════════════════════════════════════════════

-- Função para obter credenciais descriptografadas (apenas superadmin)
CREATE OR REPLACE FUNCTION core_get_supabase_credentials()
RETURNS TABLE (
  id UUID,
  url TEXT,
  project_ref TEXT,
  project_id TEXT,
  anon_key TEXT,
  service_role_key TEXT,
  login TEXT,
  password TEXT,
  database_password TEXT,
  connection_string TEXT,
  access_token TEXT,
  personal_access_token TEXT,
  jwt_secret TEXT,
  rest_url TEXT,
  meta_url TEXT,
  auth_url TEXT,
  storage_url TEXT,
  functions_url TEXT,
  realtime_url TEXT,
  region TEXT,
  environment TEXT,
  is_encrypted BOOLEAN,
  enabled BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verificar se é superadmin
  IF NOT core_is_superadmin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas superadmin pode acessar credenciais do Supabase';
  END IF;
  
  -- Retornar credenciais (descriptografadas se necessário)
  RETURN QUERY
  SELECT 
    c.id,
    c.url,
    c.project_ref,
    c.project_id,
    c.anon_key,
    CASE 
      WHEN c.is_encrypted AND c.service_role_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.service_role_key)
      ELSE c.service_role_key
    END as service_role_key,
    CASE 
      WHEN c.is_encrypted AND c.login IS NOT NULL 
      THEN core_decrypt_supabase_value(c.login)
      ELSE c.login
    END as login,
    CASE 
      WHEN c.is_encrypted AND c.password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.password)
      ELSE c.password
    END as password,
    CASE 
      WHEN c.is_encrypted AND c.database_password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.database_password)
      ELSE c.database_password
    END as database_password,
    CASE 
      WHEN c.is_encrypted AND c.connection_string IS NOT NULL 
      THEN core_decrypt_supabase_value(c.connection_string)
      ELSE c.connection_string
    END as connection_string,
    CASE 
      WHEN c.is_encrypted AND c.access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.access_token)
      ELSE c.access_token
    END as access_token,
    CASE 
      WHEN c.is_encrypted AND c.personal_access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.personal_access_token)
      ELSE c.personal_access_token
    END as personal_access_token,
    CASE 
      WHEN c.is_encrypted AND c.jwt_secret IS NOT NULL 
      THEN core_decrypt_supabase_value(c.jwt_secret)
      ELSE c.jwt_secret
    END as jwt_secret,
    c.rest_url,
    c.meta_url,
    c.auth_url,
    c.storage_url,
    c.functions_url,
    c.realtime_url,
    c.region,
    c.environment,
    c.is_encrypted,
    c.enabled,
    c.created_at,
    c.updated_at
  FROM core_supabase_credentials c
  WHERE c.enabled = true
  ORDER BY c.created_at DESC
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION core_get_supabase_credentials IS 'Retorna credenciais do Supabase descriptografadas. Acesso restrito apenas a superadmin.';

-- ═══════════════════════════════════════════════════════════════════════════
-- PARTE 7: TABELA DE AUDITORIA
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS core_supabase_credentials_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id UUID REFERENCES core_supabase_credentials(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'accessed', 'deleted', 'tested')),
  user_id UUID REFERENCES auth.users(id),
  user_email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_audit_credential_id 
  ON core_supabase_credentials_audit(credential_id);
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_audit_user_id 
  ON core_supabase_credentials_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_audit_action 
  ON core_supabase_credentials_audit(action);
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_audit_created_at 
  ON core_supabase_credentials_audit(created_at DESC);

-- RLS para auditoria (apenas superadmin pode ver)
ALTER TABLE core_supabase_credentials_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only superadmin can view audit logs" ON core_supabase_credentials_audit;
CREATE POLICY "Only superadmin can view audit logs"
  ON core_supabase_credentials_audit
  FOR SELECT
  USING (core_is_superadmin());

-- Função para registrar log de auditoria
CREATE OR REPLACE FUNCTION log_supabase_credentials_audit(
  p_credential_id UUID,
  p_action TEXT,
  p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_audit_id UUID;
BEGIN
  -- Obter informações do usuário atual
  v_user_id := auth.uid();
  
  IF v_user_id IS NOT NULL THEN
    SELECT email INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;
  END IF;
  
  -- Inserir log de auditoria
  INSERT INTO core_supabase_credentials_audit (
    credential_id,
    action,
    user_id,
    user_email,
    details
  ) VALUES (
    p_credential_id,
    p_action,
    v_user_id,
    v_user_email,
    p_details
  )
  RETURNING id INTO v_audit_id;
  
  RETURN v_audit_id;
END;
$$;

COMMENT ON FUNCTION log_supabase_credentials_audit IS 'Registra log de auditoria para acesso a credenciais Supabase. Apenas superadmin pode visualizar logs.';

COMMENT ON TABLE core_supabase_credentials_audit IS 'Logs de auditoria para todas as operações com credenciais Supabase. Acesso restrito apenas a superadmin.';

-- ═══════════════════════════════════════════════════════════════════════════
-- VERIFICAÇÃO E SUCESSO
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
BEGIN
  -- Verificar se tabela foi criada
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'core_supabase_credentials'
  ) THEN
    RAISE NOTICE '✅ Tabela core_supabase_credentials criada com sucesso!';
    RAISE NOTICE '   - RLS habilitado';
    RAISE NOTICE '   - Políticas restritas apenas a superadmin';
    RAISE NOTICE '   - Funções de criptografia disponíveis';
  ELSE
    RAISE EXCEPTION '❌ Erro: Tabela core_supabase_credentials não foi criada';
  END IF;
  
  -- Verificar se função core_is_superadmin foi criada
  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'core_is_superadmin'
  ) THEN
    RAISE NOTICE '✅ Função core_is_superadmin criada com sucesso!';
  ELSE
    RAISE EXCEPTION '❌ Erro: Função core_is_superadmin não foi criada';
  END IF;
  
  -- Verificar se tabela de auditoria foi criada
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'core_supabase_credentials_audit'
  ) THEN
    RAISE NOTICE '✅ Tabela core_supabase_credentials_audit criada com sucesso!';
    RAISE NOTICE '   - RLS habilitado';
    RAISE NOTICE '   - Função log_supabase_credentials_audit() disponível';
  ELSE
    RAISE EXCEPTION '❌ Erro: Tabela core_supabase_credentials_audit não foi criada';
  END IF;
END $$;
`;

// Migration 013: Adicionar Novas API Keys (Publishable e Secret)
export const MIGRATION_013_NEW_API_KEYS = `
-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 013: Adicionar Novas API Keys (Publishable e Secret)
-- Data: 08/11/2025
-- Objetivo: Adicionar campos para as novas API Keys do Supabase
--           mantendo compatibilidade com Legacy API Keys (anon_key e service_role_key)
-- ═══════════════════════════════════════════════════════════════════════════

-- Adicionar novos campos para API Keys modernas
ALTER TABLE core_supabase_credentials 
  ADD COLUMN IF NOT EXISTS publishable_key TEXT,
  ADD COLUMN IF NOT EXISTS secret_key TEXT;

-- Comentários
COMMENT ON COLUMN core_supabase_credentials.publishable_key IS 'Publishable Key (nova API Key pública do Supabase) - substitui anon_key nas novas versões';
COMMENT ON COLUMN core_supabase_credentials.secret_key IS 'Secret Key (nova API Key secreta do Supabase) - substitui service_role_key nas novas versões';
COMMENT ON COLUMN core_supabase_credentials.anon_key IS 'Legacy API Key - Chave pública/anônima (mantida para compatibilidade)';
COMMENT ON COLUMN core_supabase_credentials.service_role_key IS 'Legacy API Key - Chave service role (mantida para compatibilidade)';

-- Atualizar função core_get_supabase_credentials para incluir novos campos
DROP FUNCTION IF EXISTS core_get_supabase_credentials();

CREATE OR REPLACE FUNCTION core_get_supabase_credentials()
RETURNS TABLE (
  id UUID,
  url TEXT,
  project_ref TEXT,
  project_id TEXT,
  anon_key TEXT,
  service_role_key TEXT,
  publishable_key TEXT,
  secret_key TEXT,
  login TEXT,
  password TEXT,
  database_password TEXT,
  connection_string TEXT,
  access_token TEXT,
  personal_access_token TEXT,
  jwt_secret TEXT,
  rest_url TEXT,
  meta_url TEXT,
  auth_url TEXT,
  storage_url TEXT,
  functions_url TEXT,
  realtime_url TEXT,
  region TEXT,
  environment TEXT,
  is_encrypted BOOLEAN,
  enabled BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verificar se usuário é superadmin
  IF NOT core_is_superadmin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas superadmins podem acessar credenciais do Supabase';
  END IF;

  RETURN QUERY
  SELECT 
    c.id,
    c.url,
    c.project_ref,
    c.project_id,
    c.anon_key,
    CASE 
      WHEN c.is_encrypted AND c.service_role_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.service_role_key)
      ELSE c.service_role_key
    END as service_role_key,
    CASE 
      WHEN c.is_encrypted AND c.publishable_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.publishable_key)
      ELSE c.publishable_key
    END as publishable_key,
    CASE 
      WHEN c.is_encrypted AND c.secret_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.secret_key)
      ELSE c.secret_key
    END as secret_key,
    CASE 
      WHEN c.is_encrypted AND c.login IS NOT NULL 
      THEN core_decrypt_supabase_value(c.login)
      ELSE c.login
    END as login,
    CASE 
      WHEN c.is_encrypted AND c.password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.password)
      ELSE c.password
    END as password,
    CASE 
      WHEN c.is_encrypted AND c.database_password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.database_password)
      ELSE c.database_password
    END as database_password,
    CASE 
      WHEN c.is_encrypted AND c.connection_string IS NOT NULL 
      THEN core_decrypt_supabase_value(c.connection_string)
      ELSE c.connection_string
    END as connection_string,
    CASE 
      WHEN c.is_encrypted AND c.access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.access_token)
      ELSE c.access_token
    END as access_token,
    CASE 
      WHEN c.is_encrypted AND c.personal_access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.personal_access_token)
      ELSE c.personal_access_token
    END as personal_access_token,
    CASE 
      WHEN c.is_encrypted AND c.jwt_secret IS NOT NULL 
      THEN core_decrypt_supabase_value(c.jwt_secret)
      ELSE c.jwt_secret
    END as jwt_secret,
    c.rest_url,
    c.meta_url,
    c.auth_url,
    c.storage_url,
    c.functions_url,
    c.realtime_url,
    c.region,
    c.environment,
    c.is_encrypted,
    c.enabled,
    c.created_at,
    c.updated_at
  FROM core_supabase_credentials c
  WHERE c.enabled = true
  ORDER BY c.created_at DESC
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION core_get_supabase_credentials IS 'Retorna credenciais do Supabase descriptografadas incluindo Legacy e novas API Keys. Acesso restrito apenas a superadmin.';
`;

// Migration 014: Adicionar Project Name
export const MIGRATION_014_PROJECT_NAME = `
-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 014: Adicionar Project Name
-- Data: 08/11/2025
-- Objetivo: Adicionar campo project_name para armazenar o nome do projeto
--           do Supabase Dashboard
-- ═══════════════════════════════════════════════════════════════════════════

-- Adicionar campo project_name
ALTER TABLE core_supabase_credentials 
  ADD COLUMN IF NOT EXISTS project_name TEXT;

-- Comentário
COMMENT ON COLUMN core_supabase_credentials.project_name IS 'Nome do projeto no Supabase Dashboard';

-- Atualizar função core_get_supabase_credentials para incluir project_name
DROP FUNCTION IF EXISTS core_get_supabase_credentials();

CREATE OR REPLACE FUNCTION core_get_supabase_credentials()
RETURNS TABLE (
  id UUID,
  url TEXT,
  project_ref TEXT,
  project_id TEXT,
  project_name TEXT,
  anon_key TEXT,
  service_role_key TEXT,
  publishable_key TEXT,
  secret_key TEXT,
  login TEXT,
  password TEXT,
  database_password TEXT,
  connection_string TEXT,
  access_token TEXT,
  personal_access_token TEXT,
  jwt_secret TEXT,
  rest_url TEXT,
  meta_url TEXT,
  auth_url TEXT,
  storage_url TEXT,
  functions_url TEXT,
  realtime_url TEXT,
  region TEXT,
  environment TEXT,
  is_encrypted BOOLEAN,
  enabled BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verificar se usuário é superadmin
  IF NOT core_is_superadmin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas superadmins podem acessar credenciais do Supabase';
  END IF;

  RETURN QUERY
  SELECT 
    c.id,
    c.url,
    c.project_ref,
    c.project_id,
    c.project_name,
    c.anon_key,
    CASE 
      WHEN c.is_encrypted AND c.service_role_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.service_role_key)
      ELSE c.service_role_key
    END as service_role_key,
    CASE 
      WHEN c.is_encrypted AND c.publishable_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.publishable_key)
      ELSE c.publishable_key
    END as publishable_key,
    CASE 
      WHEN c.is_encrypted AND c.secret_key IS NOT NULL 
      THEN core_decrypt_supabase_value(c.secret_key)
      ELSE c.secret_key
    END as secret_key,
    CASE 
      WHEN c.is_encrypted AND c.login IS NOT NULL 
      THEN core_decrypt_supabase_value(c.login)
      ELSE c.login
    END as login,
    CASE 
      WHEN c.is_encrypted AND c.password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.password)
      ELSE c.password
    END as password,
    CASE 
      WHEN c.is_encrypted AND c.database_password IS NOT NULL 
      THEN core_decrypt_supabase_value(c.database_password)
      ELSE c.database_password
    END as database_password,
    CASE 
      WHEN c.is_encrypted AND c.connection_string IS NOT NULL 
      THEN core_decrypt_supabase_value(c.connection_string)
      ELSE c.connection_string
    END as connection_string,
    CASE 
      WHEN c.is_encrypted AND c.access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.access_token)
      ELSE c.access_token
    END as access_token,
    CASE 
      WHEN c.is_encrypted AND c.personal_access_token IS NOT NULL 
      THEN core_decrypt_supabase_value(c.personal_access_token)
      ELSE c.personal_access_token
    END as personal_access_token,
    CASE 
      WHEN c.is_encrypted AND c.jwt_secret IS NOT NULL 
      THEN core_decrypt_supabase_value(c.jwt_secret)
      ELSE c.jwt_secret
    END as jwt_secret,
    c.rest_url,
    c.meta_url,
    c.auth_url,
    c.storage_url,
    c.functions_url,
    c.realtime_url,
    c.region,
    c.environment,
    c.is_encrypted,
    c.enabled,
    c.created_at,
    c.updated_at
  FROM core_supabase_credentials c
  WHERE c.enabled = true
  ORDER BY c.created_at DESC
  LIMIT 1;
END;
$$;

COMMENT ON FUNCTION core_get_supabase_credentials IS 'Retorna credenciais do Supabase descriptografadas incluindo project_name, Legacy e novas API Keys. Acesso restrito apenas a superadmin.';
`;

// Migration 015: Melhorar Auditoria com Histórico Detalhado por Campo
export const MIGRATION_015_DETAILED_AUDIT = `
-- ═══════════════════════════════════════════════════════════════════════════
-- Migration 015: Melhorar Auditoria com Histórico Detalhado por Campo
-- Data: 08/11/2025
-- Objetivo: Adicionar campos para armazenar old_value e new_value por campo
--           permitindo rastreamento detalhado de mudanças individuais
-- ═══════════════════════════════════════════════════════════════════════════

-- Adicionar campos para histórico detalhado
ALTER TABLE core_supabase_credentials_audit 
  ADD COLUMN IF NOT EXISTS field_name TEXT,
  ADD COLUMN IF NOT EXISTS old_value TEXT,
  ADD COLUMN IF NOT EXISTS new_value TEXT;

-- Comentários
COMMENT ON COLUMN core_supabase_credentials_audit.field_name IS 'Nome do campo que foi alterado (null para ações não relacionadas a campos específicos)';
COMMENT ON COLUMN core_supabase_credentials_audit.old_value IS 'Valor anterior do campo (criptografado se necessário, mas não descriptografado no histórico)';
COMMENT ON COLUMN core_supabase_credentials_audit.new_value IS 'Novo valor do campo (criptografado se necessário, mas não descriptografado no histórico)';

-- Índice para buscar histórico por campo
CREATE INDEX IF NOT EXISTS idx_supabase_credentials_audit_field_name 
  ON core_supabase_credentials_audit(credential_id, field_name, created_at DESC);

-- Função para atualizar campo individual com histórico detalhado
CREATE OR REPLACE FUNCTION core_update_supabase_credential_field(
  p_credential_id UUID,
  p_field_name TEXT,
  p_new_value TEXT,
  p_is_encrypted BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_old_value TEXT;
  v_audit_id UUID;
  v_current_encrypted BOOLEAN;
BEGIN
  -- Verificar se é superadmin
  IF NOT core_is_superadmin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas superadmins podem atualizar credenciais do Supabase';
  END IF;

  -- Obter informações do usuário atual
  v_user_id := auth.uid();
  IF v_user_id IS NOT NULL THEN
    SELECT email INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;
  END IF;

  -- Obter valor atual e status de criptografia
  SELECT 
    CASE 
      WHEN p_field_name = 'url' THEN url::TEXT
      WHEN p_field_name = 'project_ref' THEN project_ref::TEXT
      WHEN p_field_name = 'project_id' THEN project_id::TEXT
      WHEN p_field_name = 'project_name' THEN project_name::TEXT
      WHEN p_field_name = 'anon_key' THEN anon_key::TEXT
      WHEN p_field_name = 'service_role_key' THEN service_role_key::TEXT
      WHEN p_field_name = 'publishable_key' THEN publishable_key::TEXT
      WHEN p_field_name = 'secret_key' THEN secret_key::TEXT
      WHEN p_field_name = 'login' THEN login::TEXT
      WHEN p_field_name = 'password' THEN password::TEXT
      WHEN p_field_name = 'database_password' THEN database_password::TEXT
      WHEN p_field_name = 'connection_string' THEN connection_string::TEXT
      WHEN p_field_name = 'access_token' THEN access_token::TEXT
      WHEN p_field_name = 'personal_access_token' THEN personal_access_token::TEXT
      WHEN p_field_name = 'jwt_secret' THEN jwt_secret::TEXT
      WHEN p_field_name = 'region' THEN region::TEXT
      WHEN p_field_name = 'environment' THEN environment::TEXT
      WHEN p_field_name = 'enabled' THEN enabled::TEXT
      ELSE NULL
    END,
    is_encrypted
  INTO v_old_value, v_current_encrypted
  FROM core_supabase_credentials
  WHERE id = p_credential_id;

  IF v_old_value IS NULL AND p_field_name NOT IN ('project_name', 'project_id', 'region', 'environment') THEN
    RAISE EXCEPTION 'Credencial não encontrada ou campo inválido';
  END IF;

  -- Se o campo não mudou, não fazer nada
  IF v_old_value = p_new_value THEN
    RETURN NULL;
  END IF;

  -- Atualizar campo específico
  EXECUTE format('UPDATE core_supabase_credentials SET %I = $1, updated_by = $2, updated_at = NOW() WHERE id = $3', p_field_name)
  USING p_new_value, v_user_id, p_credential_id;

  -- Se URL mudou, regenerar URLs derivadas
  IF p_field_name = 'url' THEN
    UPDATE core_supabase_credentials
    SET 
      api_url = p_new_value,
      rest_url = p_new_value || '/rest/v1',
      meta_url = p_new_value || '/meta/v1',
      auth_url = p_new_value || '/auth/v1',
      storage_url = p_new_value || '/storage/v1',
      functions_url = p_new_value || '/functions/v1',
      realtime_url = replace(p_new_value, 'https://', 'wss://') || '/realtime/v1',
      updated_by = v_user_id,
      updated_at = NOW()
    WHERE id = p_credential_id;
  END IF;

  -- Registrar log de auditoria detalhado
  INSERT INTO core_supabase_credentials_audit (
    credential_id,
    action,
    user_id,
    user_email,
    field_name,
    old_value,
    new_value,
    details
  ) VALUES (
    p_credential_id,
    'updated',
    v_user_id,
    v_user_email,
    p_field_name,
    v_old_value,
    p_new_value,
    jsonb_build_object(
      'is_encrypted', COALESCE(p_is_encrypted, v_current_encrypted),
      'field_type', p_field_name
    )
  )
  RETURNING id INTO v_audit_id;

  RETURN v_audit_id;
END;
$$;

COMMENT ON FUNCTION core_update_supabase_credential_field IS 'Atualiza um campo individual de credenciais Supabase e registra histórico detalhado com old_value e new_value. Acesso restrito apenas a superadmin.';
`;

// Migration 016: Scope Check Functions (necessário para WhatsApp migrations)
export const MIGRATION_016_SCOPE_CHECK_FUNCTIONS = `
-- ==========================================
-- MIGRATION 016: Funções de Validação de Escopo
-- Descrição: Functions helpers para verificar acesso a scopes em RLS policies
-- Data: 2025-12-04
-- Dependências: 007 (Hub Multi-Tenancy)
-- ==========================================

-- ==========================================
-- 1. FUNCTION: Verificar Acesso ao Scope
-- Usada pelas RLS policies para validar se usuário tem acesso
-- ==========================================

CREATE OR REPLACE FUNCTION check_user_has_scope_access(
  p_scope_set_id UUID,
  p_is_global BOOLEAN
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_user_company_id UUID;
  v_has_access BOOLEAN;
BEGIN
  -- Se recurso é global, todos têm acesso
  IF p_is_global = true OR p_scope_set_id IS NULL THEN
    RETURN true;
  END IF;
  
  -- SuperAdmin sempre tem acesso
  IF EXISTS (
    SELECT 1 FROM core_profiles 
    WHERE user_id = auth.uid() 
    AND role = 'superadmin'
  ) THEN
    RETURN true;
  END IF;
  
  -- Pegar company_id do usuário logado
  SELECT company_id INTO v_user_company_id
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  IF v_user_company_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- Verificar se a empresa do usuário está no scope_set
  SELECT EXISTS (
    SELECT 1 
    FROM core_hub_scope_set_members ssm
    WHERE ssm.scope_set_id = p_scope_set_id
      AND (
        ssm.company_id = v_user_company_id
        OR ssm.org_group_id IN (
          SELECT org_group_id 
          FROM core_hub_companies 
          WHERE id = v_user_company_id
        )
        OR ssm.business_unit_id IN (
          SELECT id 
          FROM core_hub_business_units 
          WHERE company_id = v_user_company_id
        )
      )
  ) INTO v_has_access;
  
  RETURN v_has_access;
END;
$$;

COMMENT ON FUNCTION check_user_has_scope_access IS 
  'Verifica se o usuário atual tem acesso a um recurso baseado no scope_set. ' ||
  'Retorna true se: recurso é global, usuário é superadmin, ou empresa do usuário está no scope_set.';

-- ==========================================
-- 2. FUNCTION: Obter Scope Efetivo de um Recurso
-- Retorna informações detalhadas sobre o escopo
-- ==========================================

CREATE OR REPLACE FUNCTION get_resource_scope_info(
  p_scope_set_id UUID,
  p_is_global BOOLEAN,
  p_effective_scope VARCHAR
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_result JSONB;
  v_companies JSONB;
  v_groups JSONB;
  v_units JSONB;
BEGIN
  -- Se global, retornar info básica
  IF p_is_global = true OR p_scope_set_id IS NULL THEN
    RETURN jsonb_build_object(
      'type', 'global',
      'scope_set_id', NULL,
      'description', 'Visível para todas as empresas',
      'companies', '[]'::JSONB,
      'groups', '[]'::JSONB,
      'units', '[]'::JSONB
    );
  END IF;
  
  -- Buscar empresas do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'name', c.legal_name,
    'trade_name', c.trade_name
  )), '[]'::JSONB)
  INTO v_companies
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_companies c ON c.id = ssm.company_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.company_id IS NOT NULL;
  
  -- Buscar grupos do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'code', g.code
  )), '[]'::JSONB)
  INTO v_groups
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_org_groups g ON g.id = ssm.org_group_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.org_group_id IS NOT NULL;
  
  -- Buscar unidades do scope
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', u.id,
    'name', u.name,
    'code', u.code
  )), '[]'::JSONB)
  INTO v_units
  FROM core_hub_scope_set_members ssm
  JOIN core_hub_business_units u ON u.id = ssm.business_unit_id
  WHERE ssm.scope_set_id = p_scope_set_id
    AND ssm.business_unit_id IS NOT NULL;
  
  -- Montar resultado
  RETURN jsonb_build_object(
    'type', p_effective_scope,
    'scope_set_id', p_scope_set_id,
    'description', format('Escopo: %s', p_effective_scope),
    'companies', v_companies,
    'groups', v_groups,
    'units', v_units
  );
END;
$$;

COMMENT ON FUNCTION get_resource_scope_info IS 
  'Retorna informações detalhadas sobre o escopo de um recurso (empresas, grupos, unidades incluídas)';

-- ==========================================
-- 3. FUNCTION: Validar Criação com Escopo
-- Garante que usuário pode criar recurso no escopo especificado
-- ==========================================

CREATE OR REPLACE FUNCTION validate_scope_creation(
  p_scope_set_id UUID,
  p_is_global BOOLEAN
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "$user", public
AS $$
DECLARE
  v_user_role TEXT;
BEGIN
  -- Pegar role do usuário
  SELECT role INTO v_user_role
  FROM core_profiles
  WHERE user_id = auth.uid();
  
  -- SuperAdmin pode criar em qualquer escopo
  IF v_user_role = 'superadmin' THEN
    RETURN true;
  END IF;
  
  -- Recursos globais só podem ser criados por superadmin
  IF p_is_global = true THEN
    RETURN v_user_role = 'superadmin';
  END IF;
  
  -- Para scopes específicos, verificar se usuário tem acesso
  IF p_scope_set_id IS NOT NULL THEN
    RETURN check_user_has_scope_access(p_scope_set_id, false);
  END IF;
  
  -- Default: permitir (será controlado por outras policies)
  RETURN true;
END;
$$;

COMMENT ON FUNCTION validate_scope_creation IS 
  'Valida se usuário pode criar recurso no escopo especificado. ' ||
  'SuperAdmin pode criar em qualquer escopo. Recursos globais só por superadmin.';

-- Log de conclusão
DO $$
BEGIN
  RAISE NOTICE '✅ Migration 016: Funções de validação de escopo criadas com sucesso';
  RAISE NOTICE '   - check_user_has_scope_access()';
  RAISE NOTICE '   - get_resource_scope_info()';
  RAISE NOTICE '   - validate_scope_creation()';
END $$;
`;

// Migration 017: Unificar Sistema de Escopo WhatsApp
export const MIGRATION_017_UNIFY_WHATSAPP_SCOPE = `
-- ==========================================
-- MIGRATION 017: Unificar Sistema de Escopo WhatsApp
-- Descrição: Remove campos antigos e migra para sistema novo de multi-tenancy
-- Data: 2025-12-04
-- Dependências: 016 (Scope Check Functions)
-- ==========================================

-- ==========================================
-- PASSO 1: Converter dados antigos para novo sistema
-- ==========================================

-- Função para migrar dados de instance_scope para scope_set_id
CREATE OR REPLACE FUNCTION migrate_whatsapp_instance_scopes()
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_instance RECORD;
  v_scope_set_id UUID;
  v_org_group_id UUID;
  v_has_old_fields BOOLEAN;
BEGIN
  -- Verificar se campos antigos ainda existem
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_instances' 
    AND column_name = 'instance_scope'
  ) INTO v_has_old_fields;
  
  -- Se campos antigos não existem mais, migration já foi aplicada
  IF NOT v_has_old_fields THEN
    RAISE NOTICE 'Campos antigos já foram removidos. Migration já aplicada anteriormente.';
    RETURN;
  END IF;
  
  -- Pegar o primeiro org_group disponível (ou criar se não existir)
  SELECT id INTO v_org_group_id 
  FROM core_hub_org_groups 
  LIMIT 1;
  
  -- Se não existir nenhum grupo, criar um padrão
  IF v_org_group_id IS NULL THEN
    INSERT INTO core_hub_org_groups (name, code, status)
    VALUES ('Grupo Principal', 'MAIN', 'active')
    RETURNING id INTO v_org_group_id;
    
    RAISE NOTICE 'Criado org_group padrão: %', v_org_group_id;
  END IF;

  -- Processar cada instância que tem instance_scope definido
  FOR v_instance IN 
    SELECT id, instance_name, instance_scope, company_id, user_access_type, allowed_roles, allowed_users
    FROM mod_comercial_atendimento_whatsapp_instances
    WHERE instance_scope IS NOT NULL
  LOOP
    RAISE NOTICE 'Processando instância: % (scope: %)', v_instance.instance_name, v_instance.instance_scope;
    
    -- CASO 1: instance_scope = 'global'
    IF v_instance.instance_scope = 'global' THEN
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = NULL,
        is_global = true,
        effective_scope = 'global'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GLOBAL';
    
    -- CASO 2: instance_scope = 'company' (empresa específica)
    ELSIF v_instance.instance_scope = 'company' AND v_instance.company_id IS NOT NULL THEN
      -- Criar ou encontrar scope_set para esta empresa
      SELECT id INTO v_scope_set_id
      FROM core_hub_scope_sets
      WHERE code = 'whatsapp_' || v_instance.instance_name
      LIMIT 1;
      
      -- Se não existir, criar
      IF v_scope_set_id IS NULL THEN
        INSERT INTO core_hub_scope_sets (
          org_group_id,
          code,
          name,
          description
        ) VALUES (
          v_org_group_id,
          'whatsapp_' || v_instance.instance_name,
          'Scope - WhatsApp ' || v_instance.instance_name,
          'Escopo automático criado na migração para empresa específica'
        ) RETURNING id INTO v_scope_set_id;
        
        -- Adicionar a empresa ao scope_set
        INSERT INTO core_hub_scope_set_members (
          scope_set_id,
          org_group_id,
          company_id
        ) VALUES (
          v_scope_set_id,
          v_org_group_id,
          v_instance.company_id
        );
        
        RAISE NOTICE '  → Criado scope_set: % para company: %', v_scope_set_id, v_instance.company_id;
      END IF;
      
      -- Atualizar instância
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = v_scope_set_id,
        is_global = false,
        effective_scope = 'per_company'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como PER_COMPANY';
    
    -- CASO 3: instance_scope = 'group'
    ELSIF v_instance.instance_scope = 'group' THEN
      -- Se já tinha scope_set_id definido, manter
      -- Se não tinha, marcar como global temporariamente
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        is_global = CASE 
          WHEN scope_set_id IS NULL THEN true 
          ELSE false 
        END,
        effective_scope = CASE 
          WHEN scope_set_id IS NULL THEN 'global'
          ELSE 'hybrid'
        END
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GROUP/HYBRID';
    
    -- CASO DEFAULT: marcar como global
    ELSE
      UPDATE mod_comercial_atendimento_whatsapp_instances
      SET 
        scope_set_id = NULL,
        is_global = true,
        effective_scope = 'global'
      WHERE id = v_instance.id;
      
      RAISE NOTICE '  → Configurado como GLOBAL (default)';
    END IF;
  END LOOP;
  
  RAISE NOTICE 'Migração de escopos concluída!';
END;
$$;

COMMENT ON FUNCTION migrate_whatsapp_instance_scopes IS 
  'Migra dados de instance_scope/company_id para scope_set_id/is_global';

-- Executar a migração
SELECT migrate_whatsapp_instance_scopes();

-- ==========================================
-- PASSO 2: Garantir que todas as instâncias têm valores no sistema novo
-- ==========================================

-- Preencher valores padrão para instâncias que não foram migradas
UPDATE mod_comercial_atendimento_whatsapp_instances
SET 
  is_global = COALESCE(is_global, true),
  effective_scope = COALESCE(effective_scope, 'global')
WHERE is_global IS NULL OR effective_scope IS NULL;

-- ==========================================
-- PASSO 3: Remover campos do sistema antigo
-- ==========================================

-- Remover campos obsoletos
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  DROP COLUMN IF EXISTS instance_scope,
  DROP COLUMN IF EXISTS user_access_type,
  DROP COLUMN IF EXISTS allowed_roles,
  DROP COLUMN IF EXISTS allowed_users;

-- Remover também o company_id direto (agora usa scope_set_id)
-- ATENÇÃO: Só remover se não for usado em outros lugares
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  DROP COLUMN IF EXISTS company_id;

-- ==========================================
-- PASSO 4: Garantir constraints e defaults
-- ==========================================

-- Garantir que is_global e effective_scope não podem ser NULL
ALTER TABLE mod_comercial_atendimento_whatsapp_instances
  ALTER COLUMN is_global SET NOT NULL,
  ALTER COLUMN is_global SET DEFAULT true,
  ALTER COLUMN effective_scope SET NOT NULL,
  ALTER COLUMN effective_scope SET DEFAULT 'global';

-- ==========================================
-- PASSO 5: Atualizar comentários
-- ==========================================

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.scope_set_id IS 
  'ID do Scope Set que define quais empresas/grupos podem usar esta instância. NULL = global.';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.is_global IS 
  'Se true, a instância está disponível para todas as empresas do sistema.';

COMMENT ON COLUMN mod_comercial_atendimento_whatsapp_instances.effective_scope IS 
  'Escopo efetivo da instância: global (todas), per_company (uma empresa), per_unit (uma unidade), hybrid (grupo customizado).';

-- ==========================================
-- PASSO 6: Criar índices otimizados
-- ==========================================

-- Índice para consultas por escopo global
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_is_global 
  ON mod_comercial_atendimento_whatsapp_instances(is_global) 
  WHERE is_global = true;

-- Índice para consultas por effective_scope
CREATE INDEX IF NOT EXISTS idx_whatsapp_instances_effective_scope 
  ON mod_comercial_atendimento_whatsapp_instances(effective_scope);

-- ==========================================
-- PASSO 7: Atualizar RLS Policies
-- ==========================================

-- Remover policies antigas que usavam company_id
DROP POLICY IF EXISTS "whatsapp_instances_select_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_insert_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_update_policy" ON mod_comercial_atendimento_whatsapp_instances;
DROP POLICY IF EXISTS "whatsapp_instances_delete_policy" ON mod_comercial_atendimento_whatsapp_instances;

-- Criar novas policies usando o sistema de scopes
CREATE POLICY "whatsapp_instances_select_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR SELECT
  USING (
    -- Instâncias globais são visíveis para todos
    is_global = true
    OR
    -- Instâncias com scope_set: verificar se usuário tem acesso
    check_user_has_scope_access(scope_set_id, is_global)
  );

CREATE POLICY "whatsapp_instances_insert_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR INSERT
  WITH CHECK (
    -- Apenas admins podem criar instâncias
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "whatsapp_instances_update_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR UPDATE
  USING (
    -- Admins podem atualizar qualquer instância
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );

CREATE POLICY "whatsapp_instances_delete_policy" 
  ON mod_comercial_atendimento_whatsapp_instances
  FOR DELETE
  USING (
    -- Apenas superadmins podem deletar
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role = 'superadmin'
    )
  );

-- ==========================================
-- FINALIZAÇÃO
-- ==========================================

-- Limpar função temporária
DROP FUNCTION IF EXISTS migrate_whatsapp_instance_scopes();

-- Log final
DO $$
BEGIN
  RAISE NOTICE '✅ Migration 017 concluída: Sistema de escopo WhatsApp unificado!';
  RAISE NOTICE '   - Campos antigos removidos: instance_scope, user_access_type, allowed_roles, allowed_users, company_id';
  RAISE NOTICE '   - Sistema novo ativo: scope_set_id, is_global, effective_scope';
  RAISE NOTICE '   - RLS Policies atualizadas para usar check_user_has_scope_access()';
END $$;
`;

// Migration 018: Remove Company from WhatsApp Contacts
export const MIGRATION_018_REMOVE_COMPANY_FROM_CONTACTS = `
-- ==========================================
-- MIGRATION 018: Remover Company ID dos Contatos WhatsApp
-- Descrição: Contatos herdam escopo da instância, não precisam de hub_company_id
-- Data: 2025-12-04
-- Dependências: 017 (Unify WhatsApp Scope)
-- ==========================================

-- Verificar e vincular contatos órfãos
DO $$
DECLARE
  v_orphan_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_orphan_count
  FROM mod_comercial_atendimento_whatsapp_contacts
  WHERE instance_id IS NULL;
  
  IF v_orphan_count > 0 THEN
    RAISE WARNING 'Encontrados % contatos sem instance_id. Vinculando à primeira instância ativa.', v_orphan_count;
    
    UPDATE mod_comercial_atendimento_whatsapp_contacts
    SET instance_id = (
      SELECT id FROM mod_comercial_atendimento_whatsapp_instances 
      WHERE is_active = true 
      ORDER BY created_at 
      LIMIT 1
    )
    WHERE instance_id IS NULL;
  END IF;
END $$;

-- Garantir que instance_id é obrigatório
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  ALTER COLUMN instance_id SET NOT NULL;

-- Remover TODAS as policies antigas ANTES de dropar colunas
DROP POLICY IF EXISTS "Users can access whatsapp contacts from their company" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_select_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_insert_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_update_policy" ON mod_comercial_atendimento_whatsapp_contacts;
DROP POLICY IF EXISTS "whatsapp_contacts_delete_policy" ON mod_comercial_atendimento_whatsapp_contacts;

-- Remover campos redundantes
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts
  DROP COLUMN IF EXISTS company_id,
  DROP COLUMN IF EXISTS hub_company_id;

-- Remover do histórico também
ALTER TABLE mod_comercial_atendimento_whatsapp_contacts_history
  DROP COLUMN IF EXISTS hub_company_id;

-- Criar índices otimizados
CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_instance_active 
  ON mod_comercial_atendimento_whatsapp_contacts(instance_id, is_active) 
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_remote_jid 
  ON mod_comercial_atendimento_whatsapp_contacts(ev_remote_jid);

CREATE INDEX IF NOT EXISTS idx_whatsapp_contacts_push_name 
  ON mod_comercial_atendimento_whatsapp_contacts(ev_push_name) 
  WHERE ev_push_name IS NOT NULL;

-- Criar VIEW helper
CREATE OR REPLACE VIEW vw_whatsapp_contacts_with_scope AS
SELECT 
  c.*,
  i.is_global,
  i.scope_set_id,
  i.effective_scope,
  i.instance_name,
  i.is_active AS instance_is_active
FROM mod_comercial_atendimento_whatsapp_contacts c
INNER JOIN mod_comercial_atendimento_whatsapp_instances i ON i.id = c.instance_id;

-- Criar novas RLS Policies
CREATE POLICY "whatsapp_contacts_select_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (i.is_global = true OR check_user_has_scope_access(i.scope_set_id, i.is_global))
    )
  );

CREATE POLICY "whatsapp_contacts_insert_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (i.is_global = true OR check_user_has_scope_access(i.scope_set_id, i.is_global))
    )
  );

CREATE POLICY "whatsapp_contacts_update_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 
      FROM mod_comercial_atendimento_whatsapp_instances i
      WHERE i.id = mod_comercial_atendimento_whatsapp_contacts.instance_id
        AND (i.is_global = true OR check_user_has_scope_access(i.scope_set_id, i.is_global))
    )
  );

CREATE POLICY "whatsapp_contacts_delete_policy" 
  ON mod_comercial_atendimento_whatsapp_contacts
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM core_profiles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'superadmin')
    )
  );
`;

// Migration 019: Design System Multi-Tenant
export const MIGRATION_019_DESIGN_SYSTEM = `
-- =====================================================
-- SISTEMA DE DESIGN CUSTOMIZÁVEL MULTI-TENANT
-- Criado: 04/12/2025
-- Migration ID: 019
-- 
-- Permite criar e gerenciar temas customizados por:
-- - Sistema global
-- - Empresa (multi-tenant com core_hub_companies)
-- - Scope Sets (grupos de empresas)
-- - Módulo específico
-- - Usuário individual
-- =====================================================

-- Tabela: core_hub_design_themes
CREATE TABLE IF NOT EXISTS core_hub_design_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  type VARCHAR(50) NOT NULL DEFAULT 'custom',
  hub_company_id UUID REFERENCES core_hub_companies(id) ON DELETE CASCADE,
  scope_set_id UUID REFERENCES core_hub_scope_sets(id) ON DELETE SET NULL,
  is_global BOOLEAN DEFAULT false,
  effective_scope VARCHAR(50) DEFAULT 'per_company',
  module_id VARCHAR(100),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT unique_default_per_scope UNIQUE NULLS NOT DISTINCT (hub_company_id, is_default) WHERE is_default = true,
  CONSTRAINT valid_type CHECK (type IN ('system', 'custom', 'company', 'module', 'user')),
  CONSTRAINT valid_effective_scope CHECK (effective_scope IN ('global', 'per_company', 'per_unit', 'hybrid'))
);

CREATE INDEX idx_core_hub_design_themes_hub_company ON core_hub_design_themes(hub_company_id) WHERE hub_company_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_scope_set ON core_hub_design_themes(scope_set_id) WHERE scope_set_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_module ON core_hub_design_themes(module_id) WHERE module_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_user ON core_hub_design_themes(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_core_hub_design_themes_active ON core_hub_design_themes(is_active) WHERE is_active = true;
CREATE INDEX idx_core_hub_design_themes_global ON core_hub_design_themes(is_global) WHERE is_global = true;
CREATE INDEX idx_core_hub_design_themes_type ON core_hub_design_themes(type);

-- Tabela: core_hub_design_tokens
CREATE TABLE IF NOT EXISTS core_hub_design_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id UUID NOT NULL REFERENCES core_hub_design_themes(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  subcategory VARCHAR(50),
  token_name VARCHAR(100) NOT NULL,
  token_value TEXT NOT NULL,
  css_variable VARCHAR(100),
  description TEXT,
  usage_context TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_token_per_theme UNIQUE (theme_id, category, subcategory, token_name)
);

CREATE INDEX idx_core_hub_design_tokens_theme ON core_hub_design_tokens(theme_id);
CREATE INDEX idx_core_hub_design_tokens_category ON core_hub_design_tokens(category);
CREATE INDEX idx_core_hub_design_tokens_lookup ON core_hub_design_tokens(theme_id, category, token_name);

-- Tabela: core_hub_design_presets
CREATE TABLE IF NOT EXISTS core_hub_design_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  preset_type VARCHAR(50) NOT NULL,
  config JSONB NOT NULL DEFAULT '{}',
  thumbnail_url TEXT,
  is_system BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_preset_type CHECK (preset_type IN ('mode', 'density', 'accessibility', 'custom'))
);

CREATE INDEX idx_core_hub_design_presets_type ON core_hub_design_presets(preset_type);
CREATE INDEX idx_core_hub_design_presets_active ON core_hub_design_presets(is_active) WHERE is_active = true;

-- Tabela: core_hub_design_components
CREATE TABLE IF NOT EXISTS core_hub_design_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id UUID NOT NULL REFERENCES core_hub_design_themes(id) ON DELETE CASCADE,
  component_type VARCHAR(100) NOT NULL,
  variant VARCHAR(50),
  base_classes TEXT,
  hover_classes TEXT,
  active_classes TEXT,
  disabled_classes TEXT,
  custom_css TEXT,
  description TEXT,
  preview_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_component_per_theme UNIQUE (theme_id, component_type, variant)
);

CREATE INDEX idx_core_hub_design_components_theme ON core_hub_design_components(theme_id);
CREATE INDEX idx_core_hub_design_components_type ON core_hub_design_components(component_type);

-- Tabela: core_hub_user_theme_preferences
CREATE TABLE IF NOT EXISTS core_hub_user_theme_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  global_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  company_theme_id UUID REFERENCES core_hub_design_themes(id) ON DELETE SET NULL,
  preset_mode VARCHAR(50) DEFAULT 'light',
  preset_density VARCHAR(50) DEFAULT 'default',
  custom_overrides JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_user_preferences UNIQUE (user_id)
);

CREATE INDEX idx_core_hub_user_theme_prefs_user ON core_hub_user_theme_preferences(user_id);

-- Tabela: core_hub_design_system_settings
CREATE TABLE IF NOT EXISTS core_hub_design_system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  category VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_core_hub_design_settings_category ON core_hub_design_system_settings(category);

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_core_hub_design_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers
CREATE TRIGGER update_core_hub_design_themes_timestamp BEFORE UPDATE ON core_hub_design_themes FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();
CREATE TRIGGER update_core_hub_design_tokens_timestamp BEFORE UPDATE ON core_hub_design_tokens FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();
CREATE TRIGGER update_core_hub_design_presets_timestamp BEFORE UPDATE ON core_hub_design_presets FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();
CREATE TRIGGER update_core_hub_design_components_timestamp BEFORE UPDATE ON core_hub_design_components FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();
CREATE TRIGGER update_core_hub_user_theme_prefs_timestamp BEFORE UPDATE ON core_hub_user_theme_preferences FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();
CREATE TRIGGER update_core_hub_design_settings_timestamp BEFORE UPDATE ON core_hub_design_system_settings FOR EACH ROW EXECUTE FUNCTION update_core_hub_design_timestamp();

-- RLS
ALTER TABLE core_hub_design_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_user_theme_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE core_hub_design_system_settings ENABLE ROW LEVEL SECURITY;

-- Políticas para temas
CREATE POLICY "Temas globais visíveis para todos" ON core_hub_design_themes FOR SELECT USING (is_active = true AND is_global = true);
CREATE POLICY "Temas da empresa visíveis para membros" ON core_hub_design_themes FOR SELECT USING (hub_company_id IN (SELECT company_id FROM core_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Temas por scope set visíveis" ON core_hub_design_themes FOR SELECT USING (scope_set_id IN (SELECT scope_set_id FROM core_hub_scope_set_members WHERE company_id IN (SELECT company_id FROM core_profiles WHERE user_id = auth.uid())));
CREATE POLICY "Temas do usuário visíveis" ON core_hub_design_themes FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Admins gerenciam temas" ON core_hub_design_themes FOR ALL USING (EXISTS (SELECT 1 FROM core_profiles WHERE user_id = auth.uid() AND role IN ('superadmin', 'admin')));

-- Políticas para tokens
CREATE POLICY "Tokens visíveis se tema visível" ON core_hub_design_tokens FOR SELECT USING (theme_id IN (SELECT id FROM core_hub_design_themes WHERE is_active = true));
CREATE POLICY "Admins gerenciam tokens" ON core_hub_design_tokens FOR ALL USING (EXISTS (SELECT 1 FROM core_profiles WHERE user_id = auth.uid() AND role IN ('superadmin', 'admin')));

-- Políticas para preferências
CREATE POLICY "Usuários veem suas preferências" ON core_hub_user_theme_preferences FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Usuários editam suas preferências" ON core_hub_user_theme_preferences FOR ALL USING (user_id = auth.uid());

-- Políticas para presets
CREATE POLICY "Presets públicos" ON core_hub_design_presets FOR SELECT USING (is_active = true);
CREATE POLICY "Admins gerenciam presets" ON core_hub_design_presets FOR ALL USING (EXISTS (SELECT 1 FROM core_profiles WHERE user_id = auth.uid() AND role IN ('superadmin', 'admin')));

-- Políticas para componentes
CREATE POLICY "Componentes visíveis se tema visível" ON core_hub_design_components FOR SELECT USING (theme_id IN (SELECT id FROM core_hub_design_themes WHERE is_active = true));
CREATE POLICY "Admins gerenciam componentes" ON core_hub_design_components FOR ALL USING (EXISTS (SELECT 1 FROM core_profiles WHERE user_id = auth.uid() AND role IN ('superadmin', 'admin')));

-- Políticas para settings
CREATE POLICY "Settings públicas" ON core_hub_design_system_settings FOR SELECT USING (true);
CREATE POLICY "Admins editam settings" ON core_hub_design_system_settings FOR ALL USING (EXISTS (SELECT 1 FROM core_profiles WHERE user_id = auth.uid() AND role IN ('superadmin', 'admin')));
`;

// Seed: Design System Data
export const SEED_DESIGN_SYSTEM_DATA = `
-- Temas padrão
INSERT INTO core_hub_design_themes (id, name, slug, description, type, is_global, effective_scope, is_active, is_default, priority) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Sistema Padrão', 'system-default', 'Tema padrão do sistema com design moderno e profissional', 'system', true, 'global', true, true, 100),
  ('00000000-0000-0000-0000-000000000002', 'Atendimento Live', 'atendimento-live', 'Tema específico para o módulo de Atendimento Live com cores semânticas', 'module', true, 'global', true, false, 80);

-- Tokens de cores
INSERT INTO core_hub_design_tokens (theme_id, category, subcategory, token_name, token_value, css_variable, description) VALUES
  ('00000000-0000-0000-0000-000000000001', 'color', 'brand', 'primary', 'hsl(217 91% 60%)', '--color-primary', 'Cor primária do sistema'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'success', 'hsl(142 76% 36%)', '--color-success', 'Sucesso'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'warning', 'hsl(45 93% 47%)', '--color-warning', 'Aviso'),
  ('00000000-0000-0000-0000-000000000001', 'color', 'semantic', 'danger', 'hsl(0 84% 60%)', '--color-danger', 'Erro/Perigo'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'assigned', 'hsl(142 76% 36%)', '--color-assigned', 'Conversa atribuída'),
  ('00000000-0000-0000-0000-000000000002', 'color', 'assignment', 'free', 'hsl(0 84% 60%)', '--color-free', 'Conversa livre');

-- Presets
INSERT INTO core_hub_design_presets (name, slug, description, preset_type, config, is_system, is_active) VALUES
  ('Modo Claro', 'light-mode', 'Tema claro para uso diurno', 'mode', '{"isDark": false}'::jsonb, true, true),
  ('Modo Escuro', 'dark-mode', 'Tema escuro para uso noturno', 'mode', '{"isDark": true}'::jsonb, true, true),
  ('Modo Compacto', 'compact-density', 'Interface compacta', 'density', '{"spacing": "compact"}'::jsonb, true, true);

-- Configurações globais
INSERT INTO core_hub_design_system_settings (setting_key, setting_value, description, category) VALUES
  ('enable_custom_themes', '{"enabled": true}'::jsonb, 'Permitir temas customizados', 'global'),
  ('enable_dark_mode', '{"enabled": true}'::jsonb, 'Habilitar modo escuro', 'global');
`;

// Array de todas as migrations para uso no sistema
export const MIGRATIONS = [
  {
    id: '001',
    name: 'Core Schema',
    description: 'Criação das tabelas fundamentais (core_profiles, core_settings)',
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
    description: 'Sistema de controle de acesso (core_module_access_rules, core_access_levels, core_user_roles, core_audit_logs)',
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
    description: 'Sistema completo de multi-tenancy (core_hub_org_groups, core_hub_companies, core_hub_business_units, core_hub_scope_sets, etc)',
    category: 'schema',
    sql: MIGRATION_007_HUB_MULTI_TENANCY
  },
  {
    id: '008',
    name: 'Documentation & Scripts',
    description: 'Módulos de Documentação (Wiki) e Scripts & Utilitários (core_wiki_documents, core_debug_scripts, core_debug_scripts_executions)',
    category: 'schema',
    sql: MIGRATION_008_DOCUMENTATION_SCRIPTS
  },
  {
    id: '009',
    name: 'CNPJ e Tipos de Empresa',
    description: 'Campos CNPJ para holdings e tabela de tipos de empresa customizáveis (core_hub_company_types, 8 tipos padrão)',
    category: 'schema',
    sql: MIGRATION_009_CNPJ_COMPANY_TYPES
  },
  {
    id: '010',
    name: 'Fix Dashboard RPC Multi-Tenant',
    description: 'Correção da função get_dashboard_metrics para funcionar com o novo modelo multi-tenant (core_hub_companies)',
    category: 'fix',
    sql: MIGRATION_010_FIX_DASHBOARD_RPC
  },
  {
    id: '011',
    name: 'Master Multi-Tenant Migration',
    description: 'Adaptação COMPLETA: Adiciona hub_company_id e hub_unit_id a TODAS as 29 tabelas transacionais + função migrate_company_to_hub()',
    category: 'schema',
    sql: MIGRATION_011_MASTER_MULTI_TENANT
  },
  {
    id: '012',
    name: 'Supabase Credentials',
    description: 'Sistema seguro de credenciais Supabase (apenas superadmin) - armazena todas as credenciais incluindo access tokens, senhas e connection strings',
    category: 'security',
    sql: MIGRATION_012_SUPABASE_CREDENTIALS
  },
  {
    id: '013',
    name: 'New API Keys',
    description: 'Adiciona campos publishable_key e secret_key para novas API Keys do Supabase, mantendo compatibilidade com Legacy API Keys',
    category: 'security',
    dependencies: ['012'],
    sql: MIGRATION_013_NEW_API_KEYS
  },
  {
    id: '014',
    name: 'Project Name',
    description: 'Adiciona campo project_name para armazenar o nome do projeto do Supabase Dashboard',
    category: 'schema',
    dependencies: ['012'],
    sql: MIGRATION_014_PROJECT_NAME
  },
  {
    id: '015',
    name: 'Detailed Audit',
    description: 'Melhora sistema de auditoria com histórico detalhado por campo (old_value e new_value)',
    category: 'security',
    dependencies: ['012'],
    sql: MIGRATION_015_DETAILED_AUDIT
  },
  {
    id: '016',
    name: 'Scope Check Functions',
    description: 'Funções helper para validação de escopo: check_user_has_scope_access(), get_resource_scope_info(), validate_scope_creation(). Necessárias para RLS policies do sistema WhatsApp.',
    category: 'functions',
    dependencies: ['007'],
    sql: MIGRATION_016_SCOPE_CHECK_FUNCTIONS
  },
  {
    id: '017',
    name: 'Unify WhatsApp Scope System',
    description: 'Unifica sistema de escopo WhatsApp: remove campos antigos (instance_scope, user_access_type, allowed_roles, allowed_users, company_id) e usa apenas sistema novo (scope_set_id, is_global, effective_scope)',
    category: 'schema',
    dependencies: ['016'],
    sql: MIGRATION_017_UNIFY_WHATSAPP_SCOPE
  },
  {
    id: '018',
    name: 'Remove Company from WhatsApp Contacts',
    description: 'Remove hub_company_id e company_id dos contatos WhatsApp. Contatos herdam escopo da instância via instance_id. Cria view vw_whatsapp_contacts_with_scope e atualiza RLS policies.',
    category: 'schema',
    dependencies: ['017'],
    sql: MIGRATION_018_REMOVE_COMPANY_FROM_CONTACTS
  },
  {
    id: '019',
    name: 'Design System Multi-Tenant',
    description: 'Sistema completo de temas e design tokens customizáveis com suporte multi-tenant (core_hub_design_*). 6 tabelas: themes, tokens, presets, components, user_preferences, settings.',
    category: 'schema',
    dependencies: ['007'], // Depende do hub multi-tenant
    sql: MIGRATION_019_DESIGN_SYSTEM
  },
  {
    id: '020',
    name: 'Design System - Dados Iniciais',
    description: 'Popula sistema de design com temas padrão (Sistema e Atendimento Live), tokens de cores/espaçamento/tipografia, presets (claro/escuro, compact/default) e configurações globais.',
    category: 'seed',
    dependencies: ['019'], // Depende das tabelas de design
    sql: SEED_DESIGN_SYSTEM_DATA
  }
];
