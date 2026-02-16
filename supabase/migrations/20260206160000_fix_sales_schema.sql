-- ============================================================================
-- MIGRATION: FIX SALES SCHEMA ISSUES
-- DATE: 2026-02-06
-- DESCRIPTION: Adds missing `hub_company_id` to `mod_crm.customers` and
--              recreates `company_settings` view for compatibility.
-- ============================================================================

-- 1. Add hub_company_id to mod_crm.customers
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'mod_crm' AND tablename = 'customers') THEN
        IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'mod_crm' AND table_name = 'customers' AND column_name = 'hub_company_id') THEN
            ALTER TABLE mod_crm.customers ADD COLUMN hub_company_id UUID;
            CREATE INDEX idx_customers_hub_company_id ON mod_crm.customers(hub_company_id);
        END IF;
    END IF;
END $$;

-- 2. Refresh View `vw_mod_crm_customers` to pick up the new column
DROP VIEW IF EXISTS public.vw_mod_crm_customers;
CREATE OR REPLACE VIEW public.vw_mod_crm_customers WITH (security_invoker = true) AS SELECT * FROM mod_crm.customers;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_crm_customers TO authenticated;


-- 3. Create compatibility view `company_settings` mapping to `core.settings`
--    This fixes the 404 error when the frontend requests `company_settings`.
CREATE OR REPLACE VIEW public.company_settings AS SELECT * FROM core.settings;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.company_settings TO authenticated;
