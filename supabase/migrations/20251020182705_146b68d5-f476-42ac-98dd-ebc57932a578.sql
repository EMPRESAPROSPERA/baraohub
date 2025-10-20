-- Adicionar campos de endereço separados na tabela customers
ALTER TABLE public.customers
ADD COLUMN street_type TEXT,
ADD COLUMN street_name TEXT,
ADD COLUMN number TEXT,
ADD COLUMN block TEXT,
ADD COLUMN lot TEXT,
ADD COLUMN neighborhood TEXT,
ADD COLUMN condominium TEXT,
ADD COLUMN km TEXT,
ADD COLUMN city TEXT;

-- Criar índice para busca por cidade
CREATE INDEX IF NOT EXISTS idx_customers_city ON public.customers(city);