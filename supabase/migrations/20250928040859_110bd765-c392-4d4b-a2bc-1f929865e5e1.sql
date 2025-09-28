-- Modificar tabela quotes para usar customers
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES customers(id);

-- Adicionar campos para integração financeira
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS financial_entry_id uuid;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS payment_terms text;
ALTER TABLE quotes ADD COLUMN IF NOT EXISTS valid_until date;

-- Adicionar campos adicionais para purchase_orders 
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS financial_entry_id uuid;