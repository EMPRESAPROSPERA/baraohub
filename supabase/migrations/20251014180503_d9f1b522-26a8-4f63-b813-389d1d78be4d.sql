-- Adicionar campo de comprimento para produtos de madeira
ALTER TABLE products 
ADD COLUMN wood_length NUMERIC(10,2);

COMMENT ON COLUMN products.wood_length IS 'Comprimento da peça em metros (ex: 2.5, 3.0, 5.0)';

-- Criar índice para melhor performance nas consultas
CREATE INDEX idx_products_wood_length ON products(wood_length);

-- Criar índice composto para busca por essência e estoque
CREATE INDEX idx_products_wood_essence_stock ON products(wood_essence, stock_quantity) WHERE wood_essence IS NOT NULL;