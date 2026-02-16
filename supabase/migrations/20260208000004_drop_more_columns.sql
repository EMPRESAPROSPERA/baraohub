-- Migration: Drop Additional Obsolete Columns
-- Description: Removes weights, conversion factors, and content units as requested.

DO $$
BEGIN
    -- 1. Drop the view to allow structural changes
    DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items;

    -- 2. Recreate the view without the removed columns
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
        ci.thickness,
        ci.inventory_type,
        ci.uom,
        ci.commercial_unit,
        -- REMOVED: ci.purchase_unit,
        -- REMOVED: ci.conversion_factor,
        -- REMOVED: ci.net_weight,
        -- REMOVED: ci.gross_weight,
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
        -- REMOVED: ci.content_uom_value,
        -- REMOVED: ci.content_uom_unit,
        GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) AS effective_stock_quantity,
        CASE
            WHEN GREATEST(COALESCE(ci.stock_quantity, 0::numeric), COALESCE(diss.total_dimension_stock, 0::bigint)::numeric) > 0::numeric THEN 1
            ELSE 0
        END AS has_stock_ordering,
        COALESCE(diss.total_dimension_stock, 0::bigint) AS dimension_stock_sum
    FROM mod_stock.catalog_items ci
    LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id
    LEFT JOIN mod_stock.vw_internal_dimension_stock_sums diss ON ci.id = diss.product_id;

    -- 3. Drop columns from table
    
    -- content_uom_value
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'content_uom_value') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN content_uom_value;
    END IF;

    -- content_uom_unit
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'content_uom_unit') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN content_uom_unit;
    END IF;

    -- purchase_unit
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'purchase_unit') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN purchase_unit;
    END IF;

    -- conversion_factor
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'conversion_factor') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN conversion_factor;
    END IF;

    -- net_weight
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'net_weight') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN net_weight;
    END IF;

    -- gross_weight
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'gross_weight') THEN
        ALTER TABLE mod_stock.catalog_items DROP COLUMN gross_weight;
    END IF;

END $$;
