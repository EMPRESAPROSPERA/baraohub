BEGIN;

DO $$
DECLARE
    v_table_name text;
BEGIN
    -- 1. Determine underlying table
    -- Check mod_estoque_produto first (Standard)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mod_estoque_produto' AND table_schema = 'public') THEN
        v_table_name := 'mod_estoque_produto';
    -- Check catalog_items (Legacy)
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'catalog_items' AND table_schema = 'public') THEN
        v_table_name := 'catalog_items';
    ELSE
        -- Fallback: If neither exists, we might be in a state where only the view exists? 
        -- Or maybe the table is 'stock_products'?
        -- We'll try to guess 'catalog_items' as fallback or create it? 
        -- No, better to fail and debug if neither exists.
        RAISE NOTICE 'No product table found (checked mod_estoque_produto, catalog_items). Skipping column addition.';
        RETURN;
    END IF;

    RAISE NOTICE 'Detected Product Table: %', v_table_name;

    -- 2. Add Column is_wood
    EXECUTE 'ALTER TABLE public.' || v_table_name || ' ADD COLUMN IF NOT EXISTS is_wood BOOLEAN DEFAULT false';
    
    -- 3. Add dof_required (Just in case, though usually in fiscal)
    -- EXECUTE 'ALTER TABLE public.' || v_table_name || ' ADD COLUMN IF NOT EXISTS dof_required BOOLEAN DEFAULT false';

    -- 4. Recreate View wrapping the correct table
    -- ONLY if the view exists or we want to force it
    EXECUTE 'CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS SELECT * FROM public.' || v_table_name;
    
END $$;

COMMIT;
