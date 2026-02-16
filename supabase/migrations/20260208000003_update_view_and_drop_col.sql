-- Migration: Update View and Drop Legacy Columns (Retry with DROP VIEW)
-- Description: Updates vw_mod_stock_catalog_items to reflect new schema and drops legacy columns.

DO $$
BEGIN
    -- 1. Drop the view to allow structural changes
    -- Note: If this fails due to CASCADE requirements, we will need to address dependent objects.
    DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items;

    -- 2. Recreate the view with the new schema
    CREATE VIEW public.vw_mod_stock_catalog_items AS
    SELECT 
        ci.id,
        ci.hub_company_id,
        ci.sku,
        ci.name,
        ci.description,
        ci.height,
        ci.width,
        ci.length,
        -- REMOVED legacy columns
        ci.thickness, -- NEW
        ci.inventory_type, -- NEW
        ci.uom, -- NEW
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
        ci.dof_required,
        ci.ncm,
        ci.is_finished_product,
        ci.content_uom_value,
        ci.content_uom_unit,
        GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) AS effective_stock_quantity,
        CASE
            WHEN GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) > 0::numeric THEN 1
            ELSE 0
        END AS has_stock_ordering,
        COALESCE(diss.total_dimension_stock, 0::bigint) AS dimension_stock_sum
    FROM mod_stock.catalog_items ci
    LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id
    LEFT JOIN mod_stock.vw_internal_dimension_stock_sums diss ON ci.id = diss.product_id;

    -- 3. Drop legacy_dims
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'legacy_dims') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN legacy_dims;
    END IF;

    -- 4. Drop legacy_specs
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'legacy_specs') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN legacy_specs;
    END IF;

    -- 5. Drop dimensions
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'dimensions') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN dimensions;
    END IF;

END $$;
