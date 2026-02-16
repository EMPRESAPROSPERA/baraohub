-- Migration: Fix DOF Permissions and Writable Views
-- Description: Creates simple writable views for catalog items and stock movements to fix 404/400 errors.

BEGIN;

-- 1. Create strict writable view for Catalog Items (mod_stock.catalog_items)
-- This bypasses the complex join view (vw_mod_stock_catalog_items) which is read-only.
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items_writable;

CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items_writable WITH (security_invoker = true) AS
SELECT * FROM mod_stock.catalog_items;

GRANT ALL ON public.vw_mod_stock_catalog_items_writable TO authenticated;

-- 2. Fix Stock Movements View (vw_mod_stock_movements)
-- Drop the unnecessary INSTEAD OF trigger that breaks when columns change.
-- A simple view is automatically updatable in Postgres.
DROP TRIGGER IF EXISTS tr_vw_mod_stock_movements_ins ON public.vw_mod_stock_movements;
DROP FUNCTION IF EXISTS fn_vw_mod_stock_movements_ins();

-- Recreate view ensuring all columns are included
DROP VIEW IF EXISTS public.vw_mod_stock_movements;

CREATE OR REPLACE VIEW public.vw_mod_stock_movements WITH (security_invoker = true) AS
SELECT * FROM mod_stock.stock_movements;

GRANT ALL ON public.vw_mod_stock_movements TO authenticated;

-- 3. Ensure Dimension Balances View is up to date
-- Recreate to pick up any new columns like width/thickness/length
DROP VIEW IF EXISTS public.vw_mod_stock_dimension_balances;

CREATE OR REPLACE VIEW public.vw_mod_stock_dimension_balances WITH (security_invoker = true) AS
SELECT * FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_dimension_balances TO authenticated;

-- 4. Ensure DOF Items View is up to date (Legacy compat)
-- Make sure it points to the correct table (dof_items)
DROP VIEW IF EXISTS public.vw_mod_stock_dof_items;

CREATE OR REPLACE VIEW public.vw_mod_stock_dof_items WITH (security_invoker = true) AS
SELECT * FROM mod_stock.dof_items;

GRANT ALL ON public.vw_mod_stock_dof_items TO authenticated;

-- Ensure legacy alias exists for frontend compatibility
DROP VIEW IF EXISTS public.vw_mod_stock_dof_cargas;

CREATE OR REPLACE VIEW public.vw_mod_stock_dof_cargas WITH (security_invoker = true) AS
SELECT * FROM mod_stock.dof_items;

GRANT ALL ON public.vw_mod_stock_dof_cargas TO authenticated;

COMMIT;
