-- Adicionar coluna customer_email na tabela quotes
ALTER TABLE quotes 
ADD COLUMN IF NOT EXISTS customer_email TEXT;

COMMENT ON COLUMN quotes.customer_email IS 'Email do cliente do orçamento';