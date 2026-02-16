-- ============================================================================
-- STANDARDIZATION: Final robust migration (INSERT + DROP strategy)
-- Skips "SET SCHEMA" to avoid index name conflicts.
-- ============================================================================

BEGIN;

-- 1. Ensure Schema Exists
CREATE SCHEMA IF NOT EXISTS mod_stock;
GRANT USAGE ON SCHEMA mod_stock TO authenticated, service_role;

-- 2. Ensure Target Table Exists (mod_stock.species_catalog)
CREATE TABLE IF NOT EXISTS mod_stock.species_catalog (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    hub_company_id uuid NULL,
    popular_name text NULL,
    scientific_name text NULL,
    is_global boolean NULL DEFAULT false,
    created_at timestamp with time zone NULL DEFAULT now(),
    updated_at timestamp with time zone NULL DEFAULT now(),
    tipo_origem text NULL DEFAULT 'nativa'::text,
    mostrar_no_dof boolean NULL DEFAULT true,
    trabalhamos_com boolean NULL DEFAULT true,
    informacoes text NULL,
    observacoes text NULL,
    CONSTRAINT species_catalog_pkey PRIMARY KEY (id),
    CONSTRAINT species_catalog_unique_per_company UNIQUE (hub_company_id, popular_name, scientific_name)
);

-- Grant permissions explicitly
GRANT ALL ON mod_stock.species_catalog TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON mod_stock.species_catalog TO authenticated;

-- 3. MIGRATE DATA (Copy from Public -> Mod_Stock)
DO $$
BEGIN
    -- From public.mod_estoque_especies_catalogo
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'mod_estoque_especies_catalogo') THEN
        INSERT INTO mod_stock.species_catalog (id, hub_company_id, popular_name, scientific_name, is_global, created_at, updated_at, tipo_origem, mostrar_no_dof, trabalhamos_com, informacoes, observacoes)
        SELECT id, hub_company_id, popular_name, scientific_name, is_global, created_at, updated_at, tipo_origem, mostrar_no_dof, trabalhamos_com, informacoes, observacoes
        FROM public.mod_estoque_especies_catalogo
        ON CONFLICT (id) DO UPDATE SET
            popular_name = EXCLUDED.popular_name,
            scientific_name = EXCLUDED.scientific_name,
            tipo_origem = EXCLUDED.tipo_origem,
            mostrar_no_dof = EXCLUDED.mostrar_no_dof,
            trabalhamos_com = EXCLUDED.trabalhamos_com;
            
        -- Safe to drop now
        DROP TABLE public.mod_estoque_especies_catalogo CASCADE;
    END IF;

    -- Handle case where mod_stock.mod_estoque_especies_catalogo exists (intermediate legacy)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'mod_estoque_especies_catalogo') THEN
        INSERT INTO mod_stock.species_catalog (id, hub_company_id, popular_name, scientific_name, is_global, created_at, updated_at, tipo_origem, mostrar_no_dof, trabalhamos_com, informacoes, observacoes)
        SELECT id, hub_company_id, popular_name, scientific_name, is_global, created_at, updated_at, tipo_origem, mostrar_no_dof, trabalhamos_com, informacoes, observacoes
        FROM mod_stock.mod_estoque_especies_catalogo
        ON CONFLICT (id) DO NOTHING;
        
        DROP TABLE mod_stock.mod_estoque_especies_catalogo CASCADE;
    END IF;
END $$;

-- 4. Create/Replace Standard View (vw_mod_stock_species_catalog)
DROP VIEW IF EXISTS public.vw_mod_stock_species_catalog;

CREATE OR REPLACE VIEW public.vw_mod_stock_species_catalog WITH (security_invoker = true) AS 
SELECT * FROM mod_stock.species_catalog;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_species_catalog TO authenticated;

-- 5. Drop Legacy Tables
DROP TABLE IF EXISTS public.mod_estoque_produto_madeira CASCADE;
DROP TABLE IF EXISTS public.madeiras CASCADE;

-- 6. Update Legacy View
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
FROM mod_stock.species_catalog;

COMMIT;
