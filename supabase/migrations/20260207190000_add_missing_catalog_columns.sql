-- Add missing columns to mod_stock.catalog_items
ALTER TABLE mod_stock.catalog_items 
ADD COLUMN IF NOT EXISTS dof_required boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ncm text,
ADD COLUMN IF NOT EXISTS dof_number text,
ADD COLUMN IF NOT EXISTS dof_color_tag text;

-- Drop and Recreate the view to include new columns
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items;

CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items AS
SELECT 
    ci.id,
    ci.hub_company_id,
    ci.sku,
    ci.name,
    ci.description,
    ci.height,
    ci.width,
    ci.length,
    ci.legacy_specs,
    ci.legacy_dims,
    ci.commercial_unit,
    ci.purchase_unit,
    ci.conversion_factor,
    ci.net_weight,
    ci.gross_weight,
    ci.supplier_code,
    ci.is_active,
    ci.created_at,
    ci.updated_at,
    ci.sale_price,
    ci.cost_price,
    ci.planing_surcharge_percent,
    ci.species_id,
    ci.min_stock,
    ci.is_wood,
    ci.uom_code,
    ci.stock_quantity,
    -- New columns
    ci.dof_required,
    ci.ncm,
    ci.dof_number,
    ci.dof_color_tag,
    
    -- Joins
    sc.popular_name AS species_popular_name,
    sc.scientific_name AS species_scientific_name,
    
    -- Calculated logic from original view
    GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) AS effective_stock_quantity,
    CASE
        WHEN GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) > 0::numeric THEN 1
        ELSE 0
    END AS has_stock_ordering,
    COALESCE(diss.total_dimension_stock, 0::bigint) AS dimension_stock_sum

FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id
LEFT JOIN mod_stock.vw_internal_dimension_stock_sums diss ON ci.id = diss.product_id;

-- Grant permissions (just in case, though view owner usually handles it)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO service_role;
