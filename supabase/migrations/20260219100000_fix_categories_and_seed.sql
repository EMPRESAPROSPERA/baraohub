-- ============================================================================
-- Fix Categories: Schema corrections + Seed basic timber categories
-- Date: 2026-02-19
-- Root cause: CategoryManager fails to insert because:
--   1. mod_stock.categories missing default_uom_code column
--   2. vw_mod_stock_categories does not expose all columns
--   3. mod_stock.category_allowed_units uses unit_code but app sends uom_code
--      and table missing hub_company_id column
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. FIX mod_stock.categories — add missing columns
-- ============================================================================

ALTER TABLE mod_stock.categories
ADD COLUMN IF NOT EXISTS default_uom_code text;

-- Add hub_company_id if it doesn't exist (should exist, but be safe)
ALTER TABLE mod_stock.categories
ADD COLUMN IF NOT EXISTS hub_company_id uuid;

-- ============================================================================
-- 2. FIX vw_mod_stock_categories — expose ALL columns so inserts work
-- ============================================================================

DROP VIEW IF EXISTS public.vw_mod_stock_categories;
CREATE OR REPLACE VIEW public.vw_mod_stock_categories AS
SELECT * FROM mod_stock.categories;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_categories TO authenticated;
GRANT ALL ON public.vw_mod_stock_categories TO service_role;

-- ============================================================================
-- 3. FIX mod_stock.category_allowed_units
--    — rename unit_code to uom_code (matches CategoryManager insert)
--    — add hub_company_id (CategoryManager sends it)
-- ============================================================================

-- Rename unit_code → uom_code (PostgreSQL auto-updates constraints/indexes)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'mod_stock'
          AND table_name = 'category_allowed_units'
          AND column_name = 'unit_code'
    ) THEN
        ALTER TABLE mod_stock.category_allowed_units RENAME COLUMN unit_code TO uom_code;
    END IF;
END $$;

-- Add hub_company_id if missing
ALTER TABLE mod_stock.category_allowed_units
ADD COLUMN IF NOT EXISTS hub_company_id uuid;

-- Recreate view to reflect new columns
DROP VIEW IF EXISTS public.vw_mod_stock_category_allowed_units;
CREATE OR REPLACE VIEW public.vw_mod_stock_category_allowed_units AS
SELECT * FROM mod_stock.category_allowed_units;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_category_allowed_units TO authenticated;
GRANT ALL ON public.vw_mod_stock_category_allowed_units TO service_role;

-- ============================================================================
-- 4. SEED — Basic timber categories per company
-- ============================================================================

DO $$
DECLARE
    company_rec RECORD;
    cat_madeira_serrada UUID;
    cat_paineis_chapas UUID;
    cat_componentes UUID;
BEGIN
    FOR company_rec IN
        SELECT id FROM core.core_companies WHERE status = 'active'
    LOOP
        -- Skip if company already has categories
        IF EXISTS (
            SELECT 1 FROM mod_stock.categories
            WHERE hub_company_id = company_rec.id
            LIMIT 1
        ) THEN
            CONTINUE;
        END IF;

        -- ─── ROOT CATEGORIES ─────────────────────────────────────────────

        -- 1. Madeira Serrada (parent)
        INSERT INTO mod_stock.categories (
            hub_company_id, name, description,
            is_active, dimension_schema, default_uom_code
        )
        VALUES (
            company_rec.id,
            'MADEIRA SERRADA',
            'Produtos de madeira processada em serraria (tábuas, vigas, caibros, ripas)',
            true, 'timber', 'm³'
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO cat_madeira_serrada;

        -- Fallback if already existed (slug conflict)
        IF cat_madeira_serrada IS NULL THEN
            SELECT id INTO cat_madeira_serrada
            FROM mod_stock.categories
            WHERE hub_company_id = company_rec.id AND name = 'MADEIRA SERRADA'
            LIMIT 1;
        END IF;

        -- 2. Painéis e Chapas (parent)
        INSERT INTO mod_stock.categories (
            hub_company_id, name, description,
            is_active, dimension_schema, default_uom_code
        )
        VALUES (
            company_rec.id,
            'PAINÉIS E CHAPAS',
            'Painéis industrializados: MDF, OSB, Compensado, Aglomerado',
            true, 'timber', 'm²'
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO cat_paineis_chapas;

        IF cat_paineis_chapas IS NULL THEN
            SELECT id INTO cat_paineis_chapas
            FROM mod_stock.categories
            WHERE hub_company_id = company_rec.id AND name = 'PAINÉIS E CHAPAS'
            LIMIT 1;
        END IF;

        -- 3. Componentes e Acabamentos (parent)
        INSERT INTO mod_stock.categories (
            hub_company_id, name, description,
            is_active, dimension_schema, default_uom_code
        )
        VALUES (
            company_rec.id,
            'COMPONENTES E ACABAMENTOS',
            'Postes, toras, toretes e outros produtos em unidade',
            true, 'general', 'un'
        )
        ON CONFLICT DO NOTHING
        RETURNING id INTO cat_componentes;

        IF cat_componentes IS NULL THEN
            SELECT id INTO cat_componentes
            FROM mod_stock.categories
            WHERE hub_company_id = company_rec.id AND name = 'COMPONENTES E ACABAMENTOS'
            LIMIT 1;
        END IF;

        -- ─── SUBCATEGORIES — MADEIRA SERRADA ─────────────────────────────

        IF cat_madeira_serrada IS NOT NULL THEN

            INSERT INTO mod_stock.categories (
                hub_company_id, name, description,
                parent_id, is_active, dimension_schema, default_uom_code
            ) VALUES
            (company_rec.id, 'TÁBUA',
             'Peças de madeira serrada de baixa espessura (e < 30mm)',
             cat_madeira_serrada, true, 'timber', 'm³'),
            (company_rec.id, 'VIGA / CAIBRO',
             'Peças de seção quadrada ou retangular de maior espessura (e ≥ 30mm)',
             cat_madeira_serrada, true, 'timber', 'm³'),
            (company_rec.id, 'RIPA / SARRAFO',
             'Peças finas de pequena largura, usadas em forros e ripamento',
             cat_madeira_serrada, true, 'timber', 'm'),
            (company_rec.id, 'FORRO / LAMBRI',
             'Peças para revestimento de tetos e paredes',
             cat_madeira_serrada, true, 'timber', 'm²')
            ON CONFLICT DO NOTHING;

        END IF;

        -- ─── SUBCATEGORIES — PAINÉIS E CHAPAS ────────────────────────────

        IF cat_paineis_chapas IS NOT NULL THEN

            INSERT INTO mod_stock.categories (
                hub_company_id, name, description,
                parent_id, is_active, dimension_schema, default_uom_code
            ) VALUES
            (company_rec.id, 'MDF',
             'Medium Density Fiberboard — painéis de fibra de média densidade',
             cat_paineis_chapas, true, 'timber', 'm²'),
            (company_rec.id, 'MDP / AGLOMERADO',
             'Medium Density Particleboard — painéis de partículas de madeira',
             cat_paineis_chapas, true, 'timber', 'm²'),
            (company_rec.id, 'OSB',
             'Oriented Strand Board — painéis de tiras orientadas',
             cat_paineis_chapas, true, 'timber', 'm²'),
            (company_rec.id, 'COMPENSADO',
             'Painéis de lâminas coladas em camadas cruzadas',
             cat_paineis_chapas, true, 'timber', 'm²')
            ON CONFLICT DO NOTHING;

        END IF;

        -- ─── SUBCATEGORIES — COMPONENTES ─────────────────────────────────

        IF cat_componentes IS NOT NULL THEN

            INSERT INTO mod_stock.categories (
                hub_company_id, name, description,
                parent_id, is_active, dimension_schema, default_uom_code
            ) VALUES
            (company_rec.id, 'POSTE / TORA',
             'Peças roliças (toras, postes, mourões)',
             cat_componentes, true, 'general', 'un'),
            (company_rec.id, 'PRODUTO ACABADO',
             'Peças prontas para uso final (portas, janelas, molduras)',
             cat_componentes, true, 'general', 'un')
            ON CONFLICT DO NOTHING;

        END IF;

    END LOOP;
END $$;

-- ============================================================================
-- 5. Ensure RLS is enabled and policies exist for mod_stock.categories
-- ============================================================================

ALTER TABLE mod_stock.categories ENABLE ROW LEVEL SECURITY;

-- Drop any old permissive policies and add proper ones
DROP POLICY IF EXISTS "Enable all access for company users" ON mod_stock.categories;
DROP POLICY IF EXISTS "Users can access categories" ON mod_stock.categories;
DROP POLICY IF EXISTS "Authenticated users can manage categories" ON mod_stock.categories;

-- Simple permissive policy for authenticated users (RLS via application layer)
CREATE POLICY "authenticated_access_categories"
ON mod_stock.categories
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

COMMIT;
