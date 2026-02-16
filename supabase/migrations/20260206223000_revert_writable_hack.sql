-- Migration: Revert Writable Views Hack
-- Description: Reverts the creation of vw_mod_stock_catalog_items_writable and other temporary fixes, forcing frontend to use standard architectural paths.

BEGIN;

-- 1. Remove the "Hack" Writable View
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items_writable;

-- 2. Ensure the STANDARD view includes the restored columns
-- This should have been the correct approach: expose columns via the main view.
CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS
SELECT 
    ci.*,
    -- Helper joins if needed, but for now we just need the new columns exposed
    sc.popular_name as species_popular_name,
    sc.scientific_name as species_scientific_name,
    -- Add explicit reference to restored columns just to be safe, though ci.* covers it
    ci.stock_quantity,
    ci.dof_lote_id,
    ci.dof_number,
    ci.dof_color_tag
FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO authenticated;

-- 3. Stock Movements View (Keep as simple pass-through)
-- The previous fix here was actually correct architecturally (removing trigger), 
-- but let's ensure it's clean and doesn't rely on "hacky" triggers.
-- We keep the simple view definition which is natively updatable.
CREATE OR REPLACE VIEW public.vw_mod_stock_movements WITH (security_invoker = true) AS
SELECT * FROM mod_stock.stock_movements;

GRANT ALL ON public.vw_mod_stock_movements TO authenticated;

COMMIT;
