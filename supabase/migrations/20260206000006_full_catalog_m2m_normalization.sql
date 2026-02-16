-- Migração para normalização completa do catálogo (Many-to-Many)

-- 1. Garantir que a tabela mod_stock.materials existe
CREATE TABLE IF NOT EXISTS mod_stock.materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_company_id UUID NOT NULL REFERENCES core.core_companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(hub_company_id, name)
);

-- 2. Criar Tabelas de Junção (M2M)
CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_categories (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES mod_stock.categories(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, category_id)
);

CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_species (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    species_id UUID NOT NULL REFERENCES mod_stock.species_catalog(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, species_id)
);

CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_materials (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES mod_stock.materials(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, material_id)
);

CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_units (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    uom_id UUID NOT NULL REFERENCES core.units(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, uom_id)
);

-- 3. Habilitar RLS nas novas tabelas
ALTER TABLE mod_stock.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_species ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_units ENABLE ROW LEVEL SECURITY;

-- 4. Migrar dados existentes para as tabelas de junção
DO $$
DECLARE
    item_record RECORD;
    mat_id UUID;
    unit_id UUID;
BEGIN
    FOR item_record IN SELECT id, hub_company_id, category_id, species_id, material, unit_of_measure FROM mod_stock.catalog_items LOOP
        -- Mapear Categorias
        IF item_record.category_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_item_categories (catalog_item_id, category_id)
            VALUES (item_record.id, item_record.category_id) ON CONFLICT DO NOTHING;
        END IF;

        -- Mapear Espécies
        IF item_record.species_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_item_species (catalog_item_id, species_id)
            VALUES (item_record.id, item_record.species_id) ON CONFLICT DO NOTHING;
        END IF;

        -- Mapear Materiais (Normalizando texto para ID)
        IF item_record.material IS NOT NULL AND item_record.material <> '' THEN
            INSERT INTO mod_stock.materials (hub_company_id, name)
            VALUES (item_record.hub_company_id, item_record.material)
            ON CONFLICT (hub_company_id, name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id INTO mat_id;

            INSERT INTO mod_stock.catalog_item_materials (catalog_item_id, material_id)
            VALUES (item_record.id, mat_id) ON CONFLICT DO NOTHING;
        END IF;

        -- Mapear Unidades (Cruzando texto UOM com a tabela core.units)
        IF item_record.unit_of_measure IS NOT NULL AND item_record.unit_of_measure <> '' THEN
            SELECT id INTO unit_id FROM core.units 
            WHERE lower(abbreviation) = lower(item_record.unit_of_measure) 
            OR lower(name) = lower(item_record.unit_of_measure) LIMIT 1;

            IF unit_id IS NOT NULL THEN
                INSERT INTO mod_stock.catalog_item_units (catalog_item_id, uom_id)
                VALUES (item_record.id, unit_id) ON CONFLICT DO NOTHING;
            END IF;
        END IF;
    END LOOP;
END $$;

-- 5. Criar Views de Segurança (Gold Standard)
CREATE OR REPLACE VIEW public.vw_mod_stock_materials AS SELECT * FROM mod_stock.materials;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_categories AS SELECT * FROM mod_stock.catalog_item_categories;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_species AS SELECT * FROM mod_stock.catalog_item_species;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_materials AS SELECT * FROM mod_stock.catalog_item_materials;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_units AS SELECT * FROM mod_stock.catalog_item_units;

GRANT ALL ON public.vw_mod_stock_materials TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_categories TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_species TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_materials TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_units TO authenticated;

-- 6. Limpeza (Opcional, mas recomendado para evitar ambiguidade)
-- Nota: Deixaremos as colunas antigas por enquanto até o backend ser refatorado.
-- ALTER TABLE mod_stock.catalog_items DROP COLUMN category_id;
-- ALTER TABLE mod_stock.catalog_items DROP COLUMN species_id;
-- ALTER TABLE mod_stock.catalog_items DROP COLUMN material;
-- ALTER TABLE mod_stock.catalog_items DROP COLUMN unit_of_measure;
