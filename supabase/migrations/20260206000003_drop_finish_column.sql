-- ============================================================================
-- DROP COLUMN: Finish (Deprecated)
-- ============================================================================

BEGIN;

-- 1. Drop the Column
ALTER TABLE mod_stock.catalog_items DROP COLUMN IF EXISTS finish;

-- 2. Update/Recreate View (vw_mod_stock_catalog_items)
-- We need to recreate the view to reflect the schema change.
-- Typically, dependent views must be dropped first, but since we modify the underlying table,
-- PostgREST views might need explicit refresh.

DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items;

CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS
SELECT 
    ci.*, -- Will no longer include 'finish'
    ci.species_id as madeira_id, -- Legacy Alias
    sc.popular_name as species_popular_name,
    sc.scientific_name as species_scientific_name
FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO authenticated;

COMMIT;
