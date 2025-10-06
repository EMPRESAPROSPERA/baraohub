-- Adicionar campos de QR Code na tabela products
ALTER TABLE public.products
ADD COLUMN qr_code TEXT,
ADD COLUMN qr_code_generated_at TIMESTAMP WITH TIME ZONE;

-- Adicionar índice para busca rápida por QR code
CREATE INDEX idx_products_qr_code ON public.products(qr_code);

-- Adicionar campos para controle previsto x realizado na tabela stock_movements
ALTER TABLE public.stock_movements
ADD COLUMN predicted_quantity INTEGER,
ADD COLUMN realized_quantity INTEGER,
ADD COLUMN variance INTEGER,
ADD COLUMN order_reference TEXT,
ADD COLUMN scanned_at TIMESTAMP WITH TIME ZONE;

-- Adicionar comentários para documentação
COMMENT ON COLUMN products.qr_code IS 'Código único do produto para geração de QR Code';
COMMENT ON COLUMN stock_movements.predicted_quantity IS 'Quantidade prevista no pedido';
COMMENT ON COLUMN stock_movements.realized_quantity IS 'Quantidade realizada (contada fisicamente)';
COMMENT ON COLUMN stock_movements.variance IS 'Diferença entre realizado e previsto';
COMMENT ON COLUMN stock_movements.order_reference IS 'Referência do pedido relacionado';