-- Corrigir função create_quote_with_items para usar tabelas base ao invés de views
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
  -- Inserir orçamento na tabela base
  INSERT INTO public.mod_comercial_orcamentos_propostas (
    hub_company_id,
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

  -- Inserir itens na tabela base
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO public.mod_comercial_orcamentos_itens (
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