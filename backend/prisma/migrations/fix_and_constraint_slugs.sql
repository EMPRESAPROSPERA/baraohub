
CREATE OR REPLACE FUNCTION mod_stock.fix_duplicate_slugs() RETURNS void AS $$
DECLARE
    r RECORD;
    i INT;
    new_slug TEXT;
BEGIN
    FOR r IN 
        SELECT hub_company_id, slug, count(*) 
        FROM mod_stock.categories 
        GROUP BY hub_company_id, slug 
        HAVING count(*) > 1
    LOOP
        i := 1;
        -- Para cada slug duplicado nessa empresa, exceto o primeiro (ordenado por created_at)
        FOR r IN 
            SELECT id, slug 
            FROM mod_stock.categories 
            WHERE hub_company_id = r.hub_company_id AND slug = r.slug 
            ORDER BY created_at ASC 
            OFFSET 1
        LOOP
            new_slug := r.slug || '-' || i;
            UPDATE mod_stock.categories SET slug = new_slug WHERE id = r.id;
            i := i + 1;
        END LOOP;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Executa a correção
SELECT mod_stock.fix_duplicate_slugs();

-- Remove a função temporária
DROP FUNCTION mod_stock.fix_duplicate_slugs();

-- Cria o índice único se não existir
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE schemaname = 'mod_stock' 
        AND tablename = 'categories' 
        AND indexname = 'idx_categories_slug_unique_per_company'
    ) THEN
        CREATE UNIQUE INDEX idx_categories_slug_unique_per_company 
        ON mod_stock.categories (hub_company_id, slug);
    END IF;
END $$;
