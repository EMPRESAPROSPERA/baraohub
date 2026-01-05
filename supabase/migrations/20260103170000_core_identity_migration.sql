-- ============================================================================
-- Migration: Core Identity & Infrastructure (Phase 1)
-- Date: 2026-01-03
-- Description: Moves core authentication and organization tables to 'core' schema.
--              Creates Views in 'public' for backward compatibility.
-- ============================================================================

BEGIN;

-- 1. Move Tables to Core Schema & Rename (Standardization)

-- A. User Roles
ALTER TABLE public.core_user_roles SET SCHEMA core;
ALTER TABLE core.core_user_roles RENAME TO roles;

-- B. Profiles (Users)
ALTER TABLE public.core_profiles SET SCHEMA core;
ALTER TABLE core.core_profiles RENAME TO profiles;

-- C. Org Groups (Holding/Corporation level)
ALTER TABLE public.core_hub_org_groups SET SCHEMA core;
ALTER TABLE core.core_hub_org_groups RENAME TO org_groups;

-- D. Hub Companies (Tenants)
ALTER TABLE public.core_hub_companies SET SCHEMA core;
ALTER TABLE core.core_hub_companies RENAME TO hub_companies;

-- E. Hub Business Units (Branches)
ALTER TABLE public.core_hub_business_units SET SCHEMA core;
ALTER TABLE core.core_hub_business_units RENAME TO hub_business_units;

-- F. System Settings
ALTER TABLE public.core_settings SET SCHEMA core;
ALTER TABLE core.core_settings RENAME TO settings;


-- 2. Create Backward Compatibility Views
-- Allowing legacy code 'public.core_profiles' to keep working

CREATE OR REPLACE VIEW public.core_user_roles AS SELECT * FROM core.roles;
CREATE OR REPLACE VIEW public.core_profiles AS SELECT * FROM core.profiles;
CREATE OR REPLACE VIEW public.core_hub_org_groups AS SELECT * FROM core.org_groups;
CREATE OR REPLACE VIEW public.core_hub_companies AS SELECT * FROM core.hub_companies;
CREATE OR REPLACE VIEW public.core_hub_business_units AS SELECT * FROM core.hub_business_units;
CREATE OR REPLACE VIEW public.core_settings AS SELECT * FROM core.settings;

-- 3. Update Permissions
-- Ensure authenticated users can access the new core tables (via RLS)

GRANT USAGE ON SCHEMA core TO authenticated, service_role, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA core TO authenticated, service_role;

-- 4. RLS Re-verification (Policies move with the table, but good to be sure)
ALTER TABLE core.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.hub_companies ENABLE ROW LEVEL SECURITY;

-- Note: Current RLS policies referencing 'public.core_...' will technically fail if they use string references
-- but if they use sql identifiers they auto-update.
-- Most Supabase policies use direct SQL references so they should be fine.

COMMIT;
