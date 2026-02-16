-- Migração para normalizar o sistema de tags do catálogo
-- 1. Criar tabela de Tags (Escopada por Empresa)
CREATE TABLE IF NOT EXISTS mod_stock.tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_company_id UUID NOT NULL REFERENCES core.core_companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#A48CF0',
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(hub_company_id, name)
);

-- 2. Criar tabela de junção (M2M) entre Catálogo e Tags
CREATE TABLE IF NOT EXISTS mod_stock.catalog_item_tags (
    catalog_item_id UUID NOT NULL REFERENCES mod_stock.catalog_items(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES mod_stock.tags(id) ON DELETE CASCADE,
    PRIMARY KEY (catalog_item_id, tag_id)
);

-- 3. Habilitar RLS
ALTER TABLE mod_stock.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE mod_stock.catalog_item_tags ENABLE ROW LEVEL SECURITY;

-- 4. Criar Políticas de Segurança (Exemplo simplificado)
CREATE POLICY "Users can view tags from their company" ON mod_stock.tags
    FOR SELECT USING (hub_company_id = (auth.jwt() ->> 'hub_company_id')::uuid);

-- 5. Migrar dados existentes do array tags para a nova estrutura
-- Nota: Isso assume que o array de strings em mod_stock.catalog_items.tags deve ser transformado em registros reais
DO $$
DECLARE
    item_record RECORD;
    tag_name TEXT;
    tag_uuid UUID;
BEGIN
    FOR item_record IN SELECT id, hub_company_id, tags FROM mod_stock.catalog_items WHERE tags IS NOT NULL AND array_length(tags, 1) > 0 LOOP
        FOREACH tag_name IN ARRAY item_record.tags LOOP
            -- Garantir que a tag existe para aquela empresa
            INSERT INTO mod_stock.tags (hub_company_id, name)
            VALUES (item_record.hub_company_id, tag_name)
            ON CONFLICT (hub_company_id, name) DO UPDATE SET name = EXCLUDED.name
            RETURNING id INTO tag_uuid;

            -- Criar o vínculo
            INSERT INTO mod_stock.catalog_item_tags (catalog_item_id, tag_id)
            VALUES (item_record.id, tag_uuid)
            ON CONFLICT DO NOTHING;
        END LOOP;
    END LOOP;
END $$;

-- 6. Adicionar uma view de segurança para o frontend (Gold Standard)
CREATE OR REPLACE VIEW public.vw_mod_stock_tags AS
SELECT * FROM mod_stock.tags;

CREATE OR REPLACE VIEW public.vw_mod_stock_catalog_item_tags AS
SELECT * FROM mod_stock.catalog_item_tags;

GRANT ALL ON public.vw_mod_stock_tags TO authenticated;
GRANT ALL ON public.vw_mod_stock_catalog_item_tags TO authenticated;
