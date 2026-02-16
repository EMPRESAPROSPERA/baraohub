-- Add pricing columns to product_variations
ALTER TABLE mod_stock.product_variations 
ADD COLUMN IF NOT EXISTS cost_price NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS sale_price NUMERIC(10,2);

-- Comment on columns
COMMENT ON COLUMN mod_stock.product_variations.cost_price IS 'Preço de Custo específico desta variação/essência';
COMMENT ON COLUMN mod_stock.product_variations.sale_price IS 'Preço de Venda específico desta variação/essência';
