-- ============================================================================
-- MIGRATION: MOVE TABLES TO SCHEMAS (CLEAN PUBLIC)
-- DATE: 2026-01-24
-- DESCRIPTION: Moves tables from 'public' to specific schemas (core, mod_crm, etc.)
--              and recreates Views in 'public' to point to the new locations.
-- ============================================================================

-- 1. Create Schemas
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS mod_crm;
CREATE SCHEMA IF NOT EXISTS mod_finance;
CREATE SCHEMA IF NOT EXISTS mod_production;
CREATE SCHEMA IF NOT EXISTS mod_logistics;
CREATE SCHEMA IF NOT EXISTS mod_rh;
CREATE SCHEMA IF NOT EXISTS mod_attendance;

-- Grant permissions to authenticated users to access new schemas
GRANT USAGE ON SCHEMA core TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_crm TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_finance TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_production TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_logistics TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_rh TO authenticated, service_role;
GRANT USAGE ON SCHEMA mod_attendance TO authenticated, service_role;

-- 2. Move CORE Tables
DO $$ 
BEGIN
    -- PROFILES: Normalize to core.profiles
    -- Case A: Table is already 'core.core_profiles' -> Rename to 'profiles'
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'core' AND tablename = 'core_profiles') THEN
        ALTER TABLE core.core_profiles RENAME TO profiles;
    
    -- Case B: Table is 'public.core_profiles' -> Move to core, then rename
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'core_profiles') THEN
        ALTER TABLE public.core_profiles SET SCHEMA core;
        ALTER TABLE core.core_profiles RENAME TO profiles;
        
    -- Case C: Table is 'public.profiles' -> Move to core
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'profiles') THEN
        ALTER TABLE public.profiles SET SCHEMA core;
    END IF;

    -- SETTINGS: Normalize to core.settings
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'core' AND tablename = 'core_settings') THEN
        ALTER TABLE core.core_settings RENAME TO settings;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'core_settings') THEN
        ALTER TABLE public.core_settings SET SCHEMA core;
        ALTER TABLE core.core_settings RENAME TO settings;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'settings') THEN
        ALTER TABLE public.settings SET SCHEMA core;
    END IF;

    -- UNITS: Normalize to core.units
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'core' AND tablename = 'core_units') THEN
        ALTER TABLE core.core_units RENAME TO units;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'core_units') THEN
        ALTER TABLE public.core_units SET SCHEMA core;
        ALTER TABLE core.core_units RENAME TO units;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'units') THEN
        ALTER TABLE public.units SET SCHEMA core;
    END IF;

    -- USER ROLES: Normalize to core.user_roles
    -- Case A: Table is 'core.roles' (Found in audit) -> Rename to 'user_roles'
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'core' AND tablename = 'roles') THEN
        ALTER TABLE core.roles RENAME TO user_roles;
    -- Case B: Already correct
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'core' AND tablename = 'user_roles') THEN
        -- Do nothing, already consistent
        NULL;
    END IF;
END $$;

-- 2.5 Cleanup Legacy Views (that might block things or confusion)
-- 2.5 Update Legacy Views (Don't DROP as it breaks RLS policies)
-- 2.5 Update Legacy Views (SKIPPED due to dependencies/column mismatch)
-- We leave them as is for now. Postgres should update references if tables were renamed.
-- CREATE OR REPLACE VIEW public.profiles AS SELECT * FROM core.profiles;
-- CREATE OR REPLACE VIEW public.settings AS SELECT * FROM core.settings;
-- CREATE OR REPLACE VIEW public.user_roles AS SELECT * FROM core.user_roles;
-- CREATE OR REPLACE VIEW public.core_profiles AS SELECT * FROM core.profiles;
-- CREATE OR REPLACE VIEW public.core_user_roles AS SELECT * FROM core.user_roles;

-- 3. Move CRM Tables
-- 3. Move/Normalize CRM Tables
DO $$ 
BEGIN
    -- CUSTOMERS: Normalize to mod_crm.customers
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'mod_crm' AND tablename = 'mod_crm_customers') THEN
        ALTER TABLE mod_crm.mod_crm_customers RENAME TO customers;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'customers') THEN
        ALTER TABLE public.customers SET SCHEMA mod_crm;
    END IF;

    -- LEADS: Normalize to mod_crm.leads
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'mod_crm' AND tablename = 'mod_crm_leads') THEN
        ALTER TABLE mod_crm.mod_crm_leads RENAME TO leads;
    ELSIF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'leads') THEN
        ALTER TABLE public.leads SET SCHEMA mod_crm;
    END IF;

    -- CONTACTS:
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'contacts') THEN
        ALTER TABLE public.contacts SET SCHEMA mod_crm;
    END IF;
END $$;

-- 4. Recreate Views to Point to New Locations
-- Note: We drop previous views first to ensure no conflicts

-- Core Views
DROP VIEW IF EXISTS public.vw_core_profiles;
CREATE OR REPLACE VIEW public.vw_core_profiles WITH (security_invoker = true) AS SELECT * FROM core.profiles;

DROP VIEW IF EXISTS public.vw_core_settings;
CREATE OR REPLACE VIEW public.vw_core_settings WITH (security_invoker = true) AS SELECT * FROM core.settings;

DROP VIEW IF EXISTS public.vw_core_units;
CREATE OR REPLACE VIEW public.vw_core_units WITH (security_invoker = true) AS SELECT * FROM core.units;

DROP VIEW IF EXISTS public.vw_core_user_roles;
CREATE OR REPLACE VIEW public.vw_core_user_roles WITH (security_invoker = true) AS SELECT * FROM core.user_roles;

-- CRM Views
DROP VIEW IF EXISTS public.vw_mod_crm_customers;
CREATE OR REPLACE VIEW public.vw_mod_crm_customers WITH (security_invoker = true) AS SELECT * FROM mod_crm.customers;

DROP VIEW IF EXISTS public.vw_mod_crm_leads;
CREATE OR REPLACE VIEW public.vw_mod_crm_leads WITH (security_invoker = true) AS SELECT * FROM mod_crm.leads;

-- 5. Fix Realtime Permissions (Grant Select on Tables)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mod_crm TO authenticated;
-- (Add granular policies later if needed, but RLS travels with the table)

