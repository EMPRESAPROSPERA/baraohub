-- Adicionar colunas específicas para produtos de madereira
ALTER TABLE products 
ADD COLUMN wood_essence TEXT,
ADD COLUMN wood_type TEXT,
ADD COLUMN wood_caliber TEXT;

-- Criar índices para melhorar performance de buscas
CREATE INDEX IF NOT EXISTS idx_products_wood_essence ON products(wood_essence);
CREATE INDEX IF NOT EXISTS idx_products_wood_type ON products(wood_type);
CREATE INDEX IF NOT EXISTS idx_products_wood_caliber ON products(wood_caliber);

-- Comentários para documentação
COMMENT ON COLUMN products.wood_essence IS 'Essência da madeira (ex: EUCALIPTO, PINUS, etc)';
COMMENT ON COLUMN products.wood_type IS 'Tipo de produto (ex: ROLIÇO, TÁBUA, etc)';
COMMENT ON COLUMN products.wood_caliber IS 'Bitola/medida do produto (ex: 02 A 04 X 3.00)';