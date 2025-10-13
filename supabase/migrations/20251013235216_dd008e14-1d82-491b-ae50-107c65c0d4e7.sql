-- Adicionar coluna customer_type à tabela customers
ALTER TABLE public.customers 
ADD COLUMN IF NOT EXISTS customer_type TEXT NOT NULL DEFAULT 'PF' CHECK (customer_type IN ('PF', 'PJ'));

-- Adicionar comentário explicativo
COMMENT ON COLUMN public.customers.customer_type IS 'Tipo de cliente: PF (Pessoa Física) ou PJ (Pessoa Jurídica)';

-- Criar índice para melhorar performance de queries por tipo
CREATE INDEX IF NOT EXISTS idx_customers_type ON public.customers(customer_type);

-- Adicionar coluna customer_id à tabela quotes (orçamentos) se não existir
ALTER TABLE public.quotes
ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL;

-- Criar índice para relacionamento
CREATE INDEX IF NOT EXISTS idx_quotes_customer ON public.quotes(customer_id);