-- ============================================================================
-- Migração: Atualizar função RPC create_quote_with_items para usar tabela modular
-- Data: 2025-01-31
-- Descrição: Atualiza a função para inserir em mod_comercial_orcamentos_propostas
--            ao invés da tabela antiga quotes
-- ============================================================================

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
  v_hub_company_id UUID;
BEGIN
  -- Buscar hub_company_id a partir do company_id (legado) ou usar diretamente se já for hub_company_id
  -- Primeiro tenta buscar na tabela core_hub_companies
  SELECT id INTO v_hub_company_id
  FROM core_hub_companies
  WHERE id = p_company_id;
  
  -- Se não encontrou, pode ser que p_company_id já seja um hub_company_id válido
  -- ou precisa buscar mapeamento (se houver tabela de mapeamento)
  IF v_hub_company_id IS NULL THEN
    -- Se não encontrou, assume que p_company_id já é um hub_company_id válido
    v_hub_company_id := p_company_id;
  END IF;

  -- Inserir orçamento na tabela MODULAR
  INSERT INTO mod_comercial_orcamentos_propostas (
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
    v_hub_company_id,
    p_company_id, -- Manter company_id para compatibilidade
    p_customer_id,
    p_quote_type,
    p_total,
    p_status,
    p_notes,
    NOW(),
    NOW()
  )
  RETURNING id INTO v_quote_id;

  -- Inserir itens na tabela MODULAR
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    INSERT INTO mod_comercial_orcamentos_itens (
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
      COALESCE(v_item->>'description', v_item->>'observations', '') -- Usa observations se description não existir
    );
  END LOOP;

  RETURN v_quote_id;
END;
$$;

-- Comentário
COMMENT ON FUNCTION public.create_quote_with_items IS 
'Cria orçamento com itens na tabela modular mod_comercial_orcamentos_propostas. Atualizado em 2025-01-31 para usar tabelas modulares.';

