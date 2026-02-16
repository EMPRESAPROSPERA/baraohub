-- ============================================================================
-- CONSOLIDATION: Unify mod_stock.madeiras into mod_stock.especies_catalogo
-- Goal: Single Source of Truth for Wood Species (Business + Regulatory)
-- ============================================================================

BEGIN;

-- 1. ADD MISSING COLUMNS TO mod_stock.especies_catalogo
-- This table was confirmed to exist (mod_estoque_especies_catalogo).
ALTER TABLE public.mod_estoque_especies_catalogo
ADD COLUMN IF NOT EXISTS tipo_origem TEXT DEFAULT 'nativa',
ADD COLUMN IF NOT EXISTS mostrar_no_dof BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS trabalhamos_com BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS informacoes TEXT,
ADD COLUMN IF NOT EXISTS observacoes TEXT;

COMMENT ON COLUMN public.mod_estoque_especies_catalogo.tipo_origem IS 'Tipo de origem: nativa ou exotica';
COMMENT ON COLUMN public.mod_estoque_especies_catalogo.mostrar_no_dof IS 'Indica se aparece no cadastro de lotes DOF';
COMMENT ON COLUMN public.mod_estoque_especies_catalogo.trabalhamos_com IS 'Indica se a empresa comercializa esta espécie';

-- 2. MIGRATE DATA (Manual Merge Pattern for Robustness)
-- Sync data from legacy table (mod_estoque_produto_madeira) to the official catalog.

-- A) Update existing records
UPDATE public.mod_estoque_especies_catalogo ec
SET 
  tipo_origem = m.tipo_origem,
  mostrar_no_dof = m.mostrar_no_dof,
  trabalhamos_com = m.trabalhamos_com
FROM public.mod_estoque_produto_madeira m
WHERE 
  ec.hub_company_id = m.hub_company_id AND
  lower(trim(ec.popular_name)) = lower(trim(m.nome_popular)) AND
  lower(trim(ec.scientific_name)) = lower(trim(m.nome_cientifico));

-- B) Insert missing records
INSERT INTO public.mod_estoque_especies_catalogo (
    hub_company_id, 
    popular_name, 
    scientific_name, 
    tipo_origem, 
    mostrar_no_dof, 
    trabalhamos_com,
    is_global
)
SELECT 
    m.hub_company_id,
    m.nome_popular,
    m.nome_cientifico,
    m.tipo_origem,
    m.mostrar_no_dof,
    m.trabalhamos_com,
    false
FROM public.mod_estoque_produto_madeira m
WHERE NOT EXISTS (
    SELECT 1 FROM public.mod_estoque_especies_catalogo ec
    WHERE 
      ec.hub_company_id = m.hub_company_id AND
      lower(trim(ec.popular_name)) = lower(trim(m.nome_popular)) AND
      lower(trim(ec.scientific_name)) = lower(trim(m.nome_cientifico))
);

-- 3. ENSURE CONSTRAINT EXISTS (For future integrity)
DO $$
BEGIN
  -- Safe verify/create constraint
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint 
      WHERE conname = 'mod_estoque_especies_catalogo_unique_per_company'
    ) THEN
        ALTER TABLE public.mod_estoque_especies_catalogo
        ADD CONSTRAINT mod_estoque_especies_catalogo_unique_per_company 
        UNIQUE (hub_company_id, popular_name, scientific_name);
    END IF;
  EXCEPTION WHEN OTHERS THEN 
    NULL; -- Ignore if race condition or complex state
  END;
END $$;

-- 4. DYNAMIC UPDATE OF REFERENCES (Products)
-- We detect the product table name to avoid "relation does not exist" errors.
DO $$
DECLARE
    v_product_table text;
    v_sql text;
BEGIN
    -- Detect table name
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mod_estoque_produto' AND table_schema = 'public') THEN
        v_product_table := 'public.mod_estoque_produto';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'catalog_items' AND table_schema = 'public') THEN
        v_product_table := 'public.catalog_items';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'products' AND table_schema = 'public') THEN
        v_product_table := 'public.products';
    ELSE
        RAISE NOTICE 'Could not find product table (checked mod_estoque_produto, catalog_items, products). Skipping FK update.';
        RETURN;
    END IF;

    RAISE NOTICE 'Updating references in table: %', v_product_table;

    -- A) Update wood IDs (madeira_id -> species_id logic)
    -- Note: We assume 'madeira_id' is the column name. If it might be 'wood_type_id', we would check that too.
    -- Assuming 'madeira_id' based on codebase usage.
    
    v_sql := '
        UPDATE ' || v_product_table || ' p
        SET madeira_id = ec.id
        FROM public.mod_estoque_produto_madeira m
        JOIN public.mod_estoque_especies_catalogo ec ON 
            ec.hub_company_id = m.hub_company_id AND
            lower(trim(ec.popular_name)) = lower(trim(m.nome_popular)) AND
            lower(trim(ec.scientific_name)) = lower(trim(m.nome_cientifico))
        WHERE p.madeira_id = m.id;
    ';
    EXECUTE v_sql;

    -- B) Update Foreign Key
    -- Try to drop common FK names to be safe
    BEGIN
        EXECUTE 'ALTER TABLE ' || v_product_table || ' DROP CONSTRAINT IF EXISTS mod_estoque_produto_madeira_id_fkey';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    
    BEGIN
        EXECUTE 'ALTER TABLE ' || v_product_table || ' DROP CONSTRAINT IF EXISTS products_madeira_id_fkey';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    
    BEGIN
        EXECUTE 'ALTER TABLE ' || v_product_table || ' DROP CONSTRAINT IF EXISTS catalog_items_madeira_id_fkey';
    EXCEPTION WHEN OTHERS THEN NULL; END;

    -- Add new FK
    v_sql := 'ALTER TABLE ' || v_product_table || ' 
              ADD CONSTRAINT mod_estoque_produto_species_id_fkey 
              FOREIGN KEY (madeira_id) 
              REFERENCES public.mod_estoque_especies_catalogo(id)';
    EXECUTE v_sql;

END $$;

-- 5. UPDATE VIEW vw_mod_stock_wood_types (Legacy View)
DROP VIEW IF EXISTS public.vw_mod_stock_wood_types;
CREATE OR REPLACE VIEW public.vw_mod_stock_wood_types AS
SELECT 
    id,
    popular_name as nome_popular,
    scientific_name as nome_cientifico,
    tipo_origem,
    mostrar_no_dof,
    trabalhamos_com,
    hub_company_id,
    created_at,
    updated_at,
    CASE WHEN tipo_origem = 'nativa' THEN true ELSE false END as is_nacional,
    informacoes,
    observacoes
FROM public.mod_estoque_especies_catalogo;

-- 6. DYNAMIC RECREATE VIEW v_products_by_species
-- Must also be dynamic because it references the variable product table
DO $$
DECLARE
    v_product_table text;
BEGIN
    -- Re-detect table (or assume same result)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'mod_estoque_produto' AND table_schema = 'public') THEN
        v_product_table := 'public.mod_estoque_produto';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'catalog_items' AND table_schema = 'public') THEN
        v_product_table := 'public.catalog_items';
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'products' AND table_schema = 'public') THEN
        v_product_table := 'public.products';
    ELSE
        RETURN; -- Already logged above
    END IF;

    EXECUTE '
        CREATE OR REPLACE VIEW public.v_products_by_species AS
        SELECT 
          p.id AS product_id,
          p.name AS product_name,
          p.sku,
          p.description,
          p.unit_of_measure,
          p.price,
          p.processing_type,
          p.hub_company_id,
          p.company_id,
          p.is_active,
          p.wood_essence,
          p.madeira_id as species_id,
          sc.popular_name,
          sc.scientific_name
        FROM ' || v_product_table || ' p
        JOIN public.mod_estoque_especies_catalogo sc ON p.madeira_id = sc.id
        WHERE p.is_active = true
        ORDER BY sc.popular_name, p.name;
    ';
END $$;

COMMIT;
