-- ============================================================================
-- REFACTOR STOCK ARCHITECTURE (CORRECTED)
-- Goal: Fix "Dimensional Amnesia" by storing dimensions in receipt (dof_items)
--       and renaming balances table for clarity (product_dimension_balances).
--       NOTE: Targets mod_stock.dof_cargas as the active table.
-- ============================================================================

BEGIN;

-- 1. Refactor Balances Table (mod_stock.comprimentos -> mod_stock.product_dimension_balances)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'comprimentos') THEN
        ALTER TABLE mod_stock.comprimentos RENAME TO product_dimension_balances;
    END IF;
END $$;

-- Add new columns to balances
ALTER TABLE mod_stock.product_dimension_balances 
ADD COLUMN IF NOT EXISTS width numeric,
ADD COLUMN IF NOT EXISTS thickness numeric;

-- 2. Refactor Items Table (mod_stock.dof_cargas -> mod_stock.dof_items)
DO $$
BEGIN
    -- Rename active table
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'dof_cargas') THEN
        ALTER TABLE mod_stock.dof_cargas RENAME TO dof_items;
    END IF;
    
    -- Rename legacy table to avoid confusion (archive it)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'mod_erp_stock_dof_cargas') THEN
        ALTER TABLE public.mod_erp_stock_dof_cargas RENAME TO legacy_mod_erp_stock_dof_cargas;
    END IF;
END $$;

-- Add new columns to dof_items
ALTER TABLE mod_stock.dof_items
ADD COLUMN IF NOT EXISTS length numeric,
ADD COLUMN IF NOT EXISTS width numeric,
ADD COLUMN IF NOT EXISTS thickness numeric;

-- 3. Update/Create Views

-- Drops to ensure clean recreation of dependent views
DROP VIEW IF EXISTS public.vw_mod_stock_length_distribution;
DROP VIEW IF EXISTS public.vw_mod_stock_dof_cargas; -- Drop old view name
DROP VIEW IF EXISTS public.vw_mod_erp_stock_dof_cargas; -- Drop legacy view if exists

-- View for Balances (used by distribution UI)
CREATE OR REPLACE VIEW public.vw_mod_stock_dimension_balances WITH (security_invoker = true) AS
SELECT * FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_dimension_balances TO authenticated;

-- Legacy alias for compatibility (until frontend is fully updated)
CREATE OR REPLACE VIEW public.vw_mod_stock_length_distribution WITH (security_invoker = true) AS
SELECT * FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_length_distribution TO authenticated;

-- View for Items (Receipts) - New Name
CREATE OR REPLACE VIEW public.vw_mod_stock_dof_items WITH (security_invoker = true) AS
SELECT * FROM mod_stock.dof_items;

GRANT ALL ON public.vw_mod_stock_dof_items TO authenticated;

-- Legacy alias for dof_cargas (so current code doesn't break immediately)
CREATE OR REPLACE VIEW public.vw_mod_stock_dof_cargas WITH (security_invoker = true) AS
SELECT * FROM mod_stock.dof_items;

GRANT ALL ON public.vw_mod_stock_dof_cargas TO authenticated;

COMMIT;
