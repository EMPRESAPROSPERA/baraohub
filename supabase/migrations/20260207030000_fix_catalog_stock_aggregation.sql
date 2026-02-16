-- Migration: Fix Catalog Stock Aggregation (Correct Sorting)
-- Description: Updates vw_mod_stock_catalog_items to sum up product_dimension_balances and main stock_quantity
--              so that items with only dimensional stock (from DOF) appear correctly in stock sorting.

BEGIN;

-- 1. Create Aggregation View (Internal)
CREATE OR REPLACE VIEW mod_stock.vw_internal_dimension_stock_sums AS
SELECT 
    product_id,
    SUM(quantity) as total_dimension_stock
FROM mod_stock.product_dimension_balances
GROUP BY product_id;

-- 2. Update Main Catalog View
CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS
SELECT 
    ci.*,
    -- Join with Species
    sc.popular_name as species_popular_name,
    sc.scientific_name as scientific_name,
    
    -- Calculate Effective Stock
    -- GREATEST is used because sometimes main stock might be stale (0) but dimensions exist.
    -- Or vice-versa if not using dimensions.
    GREATEST(
        COALESCE(ci.stock_quantity, 0), 
        COALESCE(diss.total_dimension_stock, 0)
    ) as effective_stock_quantity,

    -- Recalculate has_stock_ordering based on effective stock
    CASE 
        WHEN GREATEST(COALESCE(ci.stock_quantity, 0), COALESCE(diss.total_dimension_stock, 0)) > 0 THEN 1 
        ELSE 0 
    END as has_stock_ordering,

    -- Expose dimension sum for frontend usage without needing separate hydration (optional optimization)
    COALESCE(diss.total_dimension_stock, 0) as dimension_stock_sum

FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id
LEFT JOIN mod_stock.vw_internal_dimension_stock_sums diss ON ci.id = diss.product_id;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO authenticated;

COMMIT;
