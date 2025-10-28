
-- Sincronizar hub_company_id com company_id em produtos
UPDATE products
SET hub_company_id = company_id
WHERE hub_company_id IS NULL AND company_id IS NOT NULL;

-- Adicionar hub_company_id em product_categories
ALTER TABLE product_categories 
ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

-- Sincronizar hub_company_id em product_categories
UPDATE product_categories
SET hub_company_id = company_id
WHERE hub_company_id IS NULL AND company_id IS NOT NULL;

-- Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_products_hub_company_id 
ON products(hub_company_id) WHERE hub_company_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_product_categories_hub_company_id 
ON product_categories(hub_company_id) WHERE hub_company_id IS NOT NULL;
