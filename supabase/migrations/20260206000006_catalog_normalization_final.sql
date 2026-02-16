-- Migração para normalização híbrida do catálogo (Versão Corrigida V3)

-- 1. Criar Materiais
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

CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_materials (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES mod_stock.materials(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, material_id)
);

CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_units (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    uom_code TEXT NOT NULL REFERENCES core.units(code) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, uom_code)
);

-- 3. Adicionar coluna 1:N no Catalog Items para Unidade Principal
ALTER TABLE mod_stock.catalog_items ADD COLUMN IF NOT EXISTS uom_code TEXT REFERENCES core.units(code);

-- 4. Habilitar RLS
ALTER TABLE mod_stock.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_units ENABLE ROW LEVEL SECURITY;

-- 5. Migração de Dados
DO $$
DECLARE
    item_record RECORD;
    mat_id UUID;
    unit_code_val TEXT;
BEGIN
    FOR item_record IN SELECT id, hub_company_id, category_id, material, unit_of_measure FROM mod_stock.catalog_items LOOP
        -- Mapear Categorias
        IF item_record.category_id IS NOT NULL THEN
            INSERT INTO mod_stock.catalog_item_categories (catalog_item_id, category_id)
            VALUES (item_record.id, item_record.category_id) ON CONFLICT DO NOTHING;
        END IF;

        -- Mapear Materiais (Texto -> M2M)
        IF item_record.material IS NOT NULL AND item_record.material <> '' THEN
            INSERT INTO mod_stock.materials (hub_company_id, name)
            VALUES (item_record.hub_company_id, item_record.material)
            ON CONFLICT (hub_company_id, name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id INTO mat_id;

            INSERT INTO mod_stock.catalog_item_materials (catalog_item_id, material_id)
            VALUES (item_record.id, mat_id) ON CONFLICT DO NOTHING;
        END IF;

        -- Mapear Unidades (Texto -> 1:N e M2M)
        IF item_record.unit_of_measure IS NOT NULL AND item_record.unit_of_measure <> '' THEN
            SELECT code INTO unit_code_val FROM core.units 
            WHERE lower(label) = lower(item_record.unit_of_measure) 
            OR lower(code) = lower(item_record.unit_of_measure) LIMIT 1;

            IF unit_code_val IS NOT NULL THEN
                UPDATE mod_stock.catalog_items SET uom_code = unit_code_val WHERE id = item_record.id;
                
                INSERT INTO mod_stock.catalog_item_units (catalog_item_id, uom_code)
                VALUES (item_record.id, unit_code_val) ON CONFLICT DO NOTHING;
            END IF;
        END IF;
    END LOOP;
END $$;

-- 6. Views de Segurança (Gold Standard)
CREATE OR REPLACE VIEW public.vw_mod_stock_materials AS SELECT * FROM mod_stock.materials;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_categories AS SELECT * FROM mod_stock.catalog_item_categories;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_materials AS SELECT * FROM mod_stock.catalog_item_materials;
CREATE OR REPLACE VIEW public.vw_mod_stock_item_units AS SELECT * FROM mod_stock.catalog_item_units;

GRANT ALL ON public.vw_mod_stock_materials TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_categories TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_materials TO authenticated;
GRANT ALL ON public.vw_mod_stock_item_units TO authenticated;
