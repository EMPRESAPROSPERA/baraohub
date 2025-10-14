-- Adicionar colunas para unidade de medida e permitir quantidade decimal
ALTER TABLE products 
ADD COLUMN unit_of_measure TEXT NOT NULL DEFAULT 'un',
ADD COLUMN stock_quantity_decimal NUMERIC(10,3),
DROP COLUMN stock_quantity;

-- Renomear coluna decimal para stock_quantity
ALTER TABLE products 
RENAME COLUMN stock_quantity_decimal TO stock_quantity;

-- Atualizar valor padrão
ALTER TABLE products 
ALTER COLUMN stock_quantity SET DEFAULT 0;

COMMENT ON COLUMN products.unit_of_measure IS 'Unidade de medida: un (peça), m2 (metro quadrado), m3 (metro cúbico), m (metro linear)';
COMMENT ON COLUMN products.stock_quantity IS 'Quantidade em estoque com suporte a decimais (ex: 16.5 m²)';

-- Criar índice
CREATE INDEX idx_products_unit_measure ON products(unit_of_measure);

-- Atualizar produtos de deck e forro para m²
UPDATE products 
SET unit_of_measure = 'm2' 
WHERE wood_type IN ('Deck', 'Forro');