-- ============================================================================
-- FIX: Link Catalog Items -> Species Catalog (Gold Standard)
-- WITH SAFE ORPHAN HANDLING: Preserves lost IDs in 'description' column.
-- ============================================================================

BEGIN;

-- 1. Standardize Column Name (madeira_id -> species_id)
DO $$
BEGIN
    -- Check if column exists with old name
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_stock' AND table_name = 'catalog_items' AND column_name = 'madeira_id') THEN
        ALTER TABLE mod_stock.catalog_items RENAME COLUMN madeira_id TO species_id;
    END IF;
END $$;

-- 2. SAFE CLEANUP OF ORPHANS
-- Instead of deleting, we move the lost ID to the description field.
-- This allows manual recovery/review later.
UPDATE mod_stock.catalog_items
SET 
  description = CASE 
    WHEN description IS NULL OR description = '' 
    THEN '[⚠️ REF_MADEIRA_PERDIDA: ' || species_id::text || ']'
    ELSE description || ' [⚠️ REF_MADEIRA_PERDIDA: ' || species_id::text || ']'
  END,
  species_id = NULL
WHERE species_id IS NOT NULL 
AND species_id NOT IN (SELECT id FROM mod_stock.species_catalog);

-- 3. Add Foreign Key Constraint
-- We drop any existing potential bad constraints first
DO $$
BEGIN
    -- Try to drop old constraint if it exists (name might vary)
    BEGIN
        ALTER TABLE mod_stock.catalog_items DROP CONSTRAINT IF EXISTS catalog_items_madeira_id_fkey;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    
    BEGIN
        ALTER TABLE mod_stock.catalog_items DROP CONSTRAINT IF EXISTS catalog_items_species_id_fkey;
    EXCEPTION WHEN OTHERS THEN NULL; END;
END $$;

-- Add new standard constraint
ALTER TABLE mod_stock.catalog_items 
    ADD CONSTRAINT catalog_items_species_id_fkey 
    FOREIGN KEY (species_id) 
    REFERENCES mod_stock.species_catalog(id);

-- 4. Update/Recreate View (vw_mod_stock_catalog_items)
DROP VIEW IF EXISTS public.vw_mod_stock_catalog_items;

CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_items WITH (security_invoker = true) AS
SELECT 
    ci.*,
    ci.species_id as madeira_id, -- Legacy Alias
    sc.popular_name as species_popular_name, -- Helper join
    sc.scientific_name as species_scientific_name
FROM mod_stock.catalog_items ci
LEFT JOIN mod_stock.species_catalog sc ON ci.species_id = sc.id;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_catalog_items TO authenticated;

COMMIT;
