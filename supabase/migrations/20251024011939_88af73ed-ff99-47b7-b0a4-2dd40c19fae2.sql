-- FASE 1: ESTRUTURA DE VENDAS E COMISSÕES DO BARÃO DOS MÓVEIS

-- 1. Criar tabela de regras de comissão
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  min_sales_amount NUMERIC NOT NULL,
  max_sales_amount NUMERIC,
  base_commission_percent NUMERIC NOT NULL DEFAULT 1.0,
  bonus_amount NUMERIC NOT NULL DEFAULT 0,
  effective_commission_percent NUMERIC NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT commission_rules_min_max_check CHECK (max_sales_amount IS NULL OR max_sales_amount > min_sales_amount)
);

-- 2. Criar tabela de parcelas de vendas/orçamentos
CREATE TABLE IF NOT EXISTS public.order_installments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE,
  installment_number INTEGER NOT NULL,
  due_date DATE NOT NULL,
  amount NUMERIC NOT NULL,
  payment_method TEXT,
  payment_method_id UUID REFERENCES public.payment_methods(id),
  received_date DATE,
  received_amount NUMERIC DEFAULT 0,
  fee_amount NUMERIC DEFAULT 0,
  net_received_amount NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  bank_account TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT order_installments_installment_number_check CHECK (installment_number > 0)
);

-- 3. Adicionar campos necessários na tabela quotes se não existirem
DO $$ 
BEGIN
  -- Número do documento/pedido
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'document_number') THEN
    ALTER TABLE public.quotes ADD COLUMN document_number TEXT;
  END IF;
  
  -- Valor bruto
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'gross_amount') THEN
    ALTER TABLE public.quotes ADD COLUMN gross_amount NUMERIC;
  END IF;
  
  -- Desconto
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'discount_amount') THEN
    ALTER TABLE public.quotes ADD COLUMN discount_amount NUMERIC DEFAULT 0;
  END IF;
  
  -- Valor líquido
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'net_amount') THEN
    ALTER TABLE public.quotes ADD COLUMN net_amount NUMERIC;
  END IF;
  
  -- Taxa de cartão
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'card_fee_amount') THEN
    ALTER TABLE public.quotes ADD COLUMN card_fee_amount NUMERIC DEFAULT 0;
  END IF;
  
  -- Valor a receber
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'amount_to_receive') THEN
    ALTER TABLE public.quotes ADD COLUMN amount_to_receive NUMERIC;
  END IF;
  
  -- Valor recebido
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'received_amount') THEN
    ALTER TABLE public.quotes ADD COLUMN received_amount NUMERIC DEFAULT 0;
  END IF;
  
  -- Vendedor
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'salesperson_id') THEN
    ALTER TABLE public.quotes ADD COLUMN salesperson_id UUID REFERENCES public.core_profiles(user_id);
  END IF;
  
  -- Nome do vendedor (para histórico)
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'salesperson_name') THEN
    ALTER TABLE public.quotes ADD COLUMN salesperson_name TEXT;
  END IF;
  
  -- Método de pagamento
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'payment_method_id') THEN
    ALTER TABLE public.quotes ADD COLUMN payment_method_id UUID REFERENCES public.payment_methods(id);
  END IF;
  
  -- Data de vencimento
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'due_date') THEN
    ALTER TABLE public.quotes ADD COLUMN due_date DATE;
  END IF;
  
  -- Data de venda
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'sale_date') THEN
    ALTER TABLE public.quotes ADD COLUMN sale_date DATE;
  END IF;
  
  -- Tipo de venda
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'quotes' AND column_name = 'sale_type') THEN
    ALTER TABLE public.quotes ADD COLUMN sale_type TEXT DEFAULT 'PED';
  END IF;
END $$;

-- 4. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_commission_rules_company ON public.commission_rules(company_id);
CREATE INDEX IF NOT EXISTS idx_commission_rules_sales_range ON public.commission_rules(min_sales_amount, max_sales_amount);
CREATE INDEX IF NOT EXISTS idx_order_installments_quote ON public.order_installments(quote_id);
CREATE INDEX IF NOT EXISTS idx_order_installments_company ON public.order_installments(company_id);
CREATE INDEX IF NOT EXISTS idx_order_installments_status ON public.order_installments(status);
CREATE INDEX IF NOT EXISTS idx_order_installments_due_date ON public.order_installments(due_date);
CREATE INDEX IF NOT EXISTS idx_quotes_document_number ON public.quotes(document_number) WHERE document_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_quotes_salesperson ON public.quotes(salesperson_id) WHERE salesperson_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_quotes_sale_date ON public.quotes(sale_date) WHERE sale_date IS NOT NULL;

-- 5. Habilitar RLS
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_installments ENABLE ROW LEVEL SECURITY;

-- 6. Criar políticas RLS
CREATE POLICY "Users can access commission_rules from their company"
  ON public.commission_rules
  FOR ALL
  USING (company_id IN (SELECT company_id FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "Admins can access all commission_rules"
  ON public.commission_rules
  FOR ALL
  USING (is_admin_user());

CREATE POLICY "Users can access installments from their company"
  ON public.order_installments
  FOR ALL
  USING (company_id IN (SELECT company_id FROM public.profiles WHERE user_id = auth.uid()));

CREATE POLICY "Admins can access all installments"
  ON public.order_installments
  FOR ALL
  USING (is_admin_user());

-- 7. Trigger para atualizar updated_at
CREATE TRIGGER update_commission_rules_updated_at
  BEFORE UPDATE ON public.commission_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_order_installments_updated_at
  BEFORE UPDATE ON public.order_installments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Comentários para documentação
COMMENT ON TABLE public.commission_rules IS 'Regras de comissão progressiva para vendedores';
COMMENT ON TABLE public.order_installments IS 'Parcelas de vendas/orçamentos com controle de recebimento';
COMMENT ON COLUMN public.quotes.document_number IS 'Número do pedido/documento de venda';
COMMENT ON COLUMN public.quotes.gross_amount IS 'Valor bruto da venda antes de descontos';
COMMENT ON COLUMN public.quotes.discount_amount IS 'Valor total de descontos aplicados';
COMMENT ON COLUMN public.quotes.net_amount IS 'Valor líquido após descontos';
COMMENT ON COLUMN public.quotes.card_fee_amount IS 'Valor das taxas de cartão/máquina';
COMMENT ON COLUMN public.quotes.received_amount IS 'Valor efetivamente recebido';
COMMENT ON COLUMN public.quotes.salesperson_name IS 'Nome do vendedor responsável pela venda';