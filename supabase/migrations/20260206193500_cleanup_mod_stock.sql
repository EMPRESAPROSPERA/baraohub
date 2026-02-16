-- Migration: Cleanup mod_stock Schema (Mega Fix v3)
-- Description: Migrates ALL Foreign Keys from mod_stock_products to catalog_items and drops legacy tables.

-- 1. Helper Function to Switch FK
CREATE OR REPLACE FUNCTION mod_stock.switch_product_fk(
    p_target_schema text, 
    p_target_table text, 
    p_constraint_name text
) RETURNS void AS $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        WHERE tc.table_schema = p_target_schema 
        AND tc.table_name = p_target_table 
        AND tc.constraint_name = p_constraint_name
    ) THEN
        EXECUTE format('ALTER TABLE %I.%I DROP CONSTRAINT %I', p_target_schema, p_target_table, p_constraint_name);
        EXECUTE format('ALTER TABLE %I.%I ADD CONSTRAINT %I FOREIGN KEY (product_id) REFERENCES mod_stock.catalog_items(id)', p_target_schema, p_target_table, p_constraint_name);
    END IF;
END;
$$ LANGUAGE plpgsql;

-- 2. Resolve View Dependencies
DROP VIEW IF EXISTS public.vw_mod_stock_species;
DROP VIEW IF EXISTS mod_stock.vw_mod_stock_products; -- Dropping view depending on products

-- 3. Fix mod_crm Dependencies
DO $$ BEGIN
    -- Fix pricing_products
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'pricing_products_species_id_fkey_d716b8') THEN
        ALTER TABLE mod_crm.pricing_products DROP CONSTRAINT pricing_products_species_id_fkey_d716b8;
        ALTER TABLE mod_crm.pricing_products ADD CONSTRAINT pricing_products_species_catalog_id_fkey 
            FOREIGN KEY (species_id) REFERENCES mod_stock.species_catalog(id);
    END IF;
    
    -- Fix quote_items (Switch to catalog_items)
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'quote_items_product_id_fkey') THEN
        ALTER TABLE mod_crm.mod_crm_quote_items DROP CONSTRAINT quote_items_product_id_fkey;
        ALTER TABLE mod_crm.mod_crm_quote_items ADD CONSTRAINT quote_items_catalog_item_id_fkey
            FOREIGN KEY (product_id) REFERENCES mod_stock.catalog_items(id);
    END IF;
END $$;

-- 4. Switch mod_stock Foreign Keys (dof_items, balances, saidas)
DO $$ BEGIN
    -- dof_items
    PERFORM mod_stock.switch_product_fk('mod_stock', 'dof_items', 'dof_items_product_id_fkey');
    -- dof_saidas
    PERFORM mod_stock.switch_product_fk('mod_stock', 'dof_saidas', 'mod_erp_stock_dof_saidas_product_id_fkey');
    -- product_dimension_balances
    PERFORM mod_stock.switch_product_fk('mod_stock', 'product_dimension_balances', 'mod_estoque_produto_comprimento_product_id_fkey');
END $$;

-- 5. Drop Legacy Tables
-- mod_stock_movements (Legacy table, needs CASCADE to break dof_saidas link)
DROP TABLE IF EXISTS mod_stock.mod_stock_movements CASCADE;

-- mod_stock_products (Use CASCADE just in case)
DROP TABLE IF EXISTS mod_stock.mod_stock_products CASCADE;

-- Other Legacy Tables
DROP TABLE IF EXISTS mod_stock.species CASCADE;
DROP TABLE IF EXISTS mod_stock.madeiras CASCADE;
DROP TABLE IF EXISTS mod_stock.especies_catalogo CASCADE;
DROP TABLE IF EXISTS mod_stock.categorias CASCADE;

-- Cleanup Helper
DROP FUNCTION mod_stock.switch_product_fk;
