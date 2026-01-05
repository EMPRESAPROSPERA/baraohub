-- ============================================================================
-- Migration: Metadata-Driven Architecture (Hybrid Strategy)
-- Date: 2026-01-03
-- Description: Establishes the 'core' schema and moves Low-Code metadata tables.
--              Legacy business data remains in 'public' for safety.
-- ============================================================================

BEGIN;

-- 1. Create Schemas
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS mod_crm; -- Placeholder for future use
CREATE SCHEMA IF NOT EXISTS mod_rh;  -- Placeholder for future use

-- Grant usage on schemas
GRANT USAGE ON SCHEMA core TO postgres, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA mod_crm TO postgres, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA mod_rh TO postgres, anon, authenticated, service_role;

-- 2. Move Metadata Tables to Core
-- Check if table exists in public before moving to avoid errors on re-runs
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'ui_layouts') THEN
        ALTER TABLE public.ui_layouts SET SCHEMA core;
    END IF;

    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'automation_workflows') THEN
        ALTER TABLE public.automation_workflows SET SCHEMA core;
    END IF;
END $$;

-- 3. Create Architecture Core Tables (If not exist)

-- Core Tenants (Matches your current Company concept, but normalized for the core)
CREATE TABLE IF NOT EXISTS core.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

-- Core Modules (Registry of available modules)
CREATE TABLE IF NOT EXISTS core.modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key TEXT UNIQUE NOT NULL, -- e.g., 'mod_crm', 'mod_rh'
    name TEXT NOT NULL,
    description TEXT,
    version TEXT DEFAULT '1.0.0',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Update RLS Policies
-- (We need to re-enable RLS because moving schema might affect policies conceptually, 
-- though Postgres usually keeps them attached. Good practice to verify.)

ALTER TABLE core.ui_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE core.automation_workflows ENABLE ROW LEVEL SECURITY;

-- Ensure standard policies exist (re-creating if dropped or just ensuring)
-- Note: LogicFlow and UIBuilder currently assume 'authenticated' access.
-- We will refine this later to be Tenant-aware.

COMMIT;
