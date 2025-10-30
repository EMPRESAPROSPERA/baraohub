-- Adicionar hub_company_id à tabela wood_stock_by_length
ALTER TABLE wood_stock_by_length 
ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES core_hub_companies(id);

-- Sincronizar hub_company_id com company_id nos registros existentes
UPDATE wood_stock_by_length
SET hub_company_id = company_id
WHERE hub_company_id IS NULL AND company_id IS NOT NULL;

-- Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_wood_stock_by_length_hub_company_id 
ON wood_stock_by_length(hub_company_id) WHERE hub_company_id IS NOT NULL;

-- Criar índice composto para queries comuns
CREATE INDEX IF NOT EXISTS idx_wood_stock_by_length_product_company 
ON wood_stock_by_length(product_id, hub_company_id) WHERE hub_company_id IS NOT NULL;