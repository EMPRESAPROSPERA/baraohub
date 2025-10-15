-- ============================================
-- MIGRAÇÃO: Padronização e Isolamento de Orçamentos
-- ============================================

-- 1. Adicionar colunas ao quotes
ALTER TABLE public.quotes 
ADD COLUMN IF NOT EXISTS quote_type TEXT DEFAULT 'standard',
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 2. Marcar orçamentos existentes por empresa
UPDATE public.quotes
SET quote_type = CASE 
  WHEN company_id IN (SELECT id FROM companies WHERE code = 'moveis') THEN 'furniture'
  WHEN company_id IN (SELECT id FROM companies WHERE code = 'madeiras') THEN 'wood'
  ELSE 'standard'
END
WHERE quote_type = 'standard';

-- 3. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_quotes_company_type ON public.quotes(company_id, quote_type);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote_id ON public.quote_items(quote_id);

-- 4. Criar função RPC para criação transacional
CREATE OR REPLACE FUNCTION public.create_quote_with_items(
  p_company_id UUID,
  p_customer_id UUID,
  p_quote_type TEXT,
  p_total NUMERIC,
  p_status TEXT,
  p_notes TEXT,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote_id UUID;
  v_item JSONB;
BEGIN
  -- Inserir orçamento
  INSERT INTO public.quotes (
    company_id,
    customer_id,
    quote_type,
    total,
    status,
    notes,
    created_at,
    updated_at
  ) VALUES (
    p_company_id,
    p_customer_id,
    p_quote_type,
    p_total,
    p_status,
    p_notes,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_quote_id;

  -- Inserir itens
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO public.quote_items (
      quote_id,
      product_name,
      quantity,
      unit_price,
      total_price,
      description
    ) VALUES (
      v_quote_id,
      v_item->>'product_name',
      (v_item->>'quantity')::NUMERIC,
      (v_item->>'unit_price')::NUMERIC,
      (v_item->>'total_price')::NUMERIC,
      v_item->>'description'
    );
  END LOOP;

  RETURN v_quote_id;
END;
$$;

-- 5. Atualizar RLS policies
DROP POLICY IF EXISTS "Users can access quotes from their company" ON public.quotes;
CREATE POLICY "Users can access quotes from their company"
ON public.quotes
FOR ALL
USING (
  company_id IN (
    SELECT company_id 
    FROM profiles 
    WHERE user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can access quote_items from their company" ON public.quote_items;
CREATE POLICY "Users can access quote_items from their company"
ON public.quote_items
FOR ALL
USING (
  quote_id IN (
    SELECT id FROM quotes 
    WHERE company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE user_id = auth.uid()
    )
  )
);