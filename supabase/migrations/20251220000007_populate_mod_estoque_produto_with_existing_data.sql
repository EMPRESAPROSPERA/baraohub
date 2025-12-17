-- ============================================================================
-- POPULAR TABELA mod_estoque_produto COM DADOS EXISTENTES
-- Baseado nos produtos que aparecem na interface (ARAME759952, ARAME760, etc.)
-- ============================================================================

BEGIN;

-- Variável para armazenar o hub_company_id
DO $$
DECLARE
  v_company_id UUID := '82ad5117-23a3-4b42-aa3e-df3a78ca89ec';
BEGIN
  -- Verificar se produto já existe antes de inserir
  -- Produto: ARAME759952 - Arame BRUTO - Recozido
  IF NOT EXISTS (
    SELECT 1 FROM public.mod_estoque_produto 
    WHERE sku = 'ARAME759952' AND hub_company_id = v_company_id
  ) THEN
    INSERT INTO public.mod_estoque_produto (
      hub_company_id,
      name,
      sku,
      description,
      stock_quantity,
      min_stock_quantity,
      unit_of_measure,
      price,
      cost,
      unit_price,
      is_active,
      created_at,
      updated_at
    ) VALUES (
      v_company_id,
      'Arame BRUTO - Recozido',
      'ARAME759952',
      'Arame bruto recozido',
      12, -- Estoque atual
      9,  -- Estoque mínimo
      'kg', -- Unidade de medida
      16.39, -- Preço de venda
      10.20, -- Custo
      16.39, -- Preço unitário
      true,
      now(),
      now()
    );
  ELSE
    -- Atualizar se já existir
    UPDATE public.mod_estoque_produto
    SET
      name = 'Arame BRUTO - Recozido',
      description = 'Arame bruto recozido',
      stock_quantity = 12,
      min_stock_quantity = 9,
      unit_of_measure = 'kg',
      price = 16.39,
      cost = 10.20,
      unit_price = 16.39,
      is_active = true,
      updated_at = now()
    WHERE sku = 'ARAME759952' AND hub_company_id = v_company_id;
  END IF;

  -- Produto: ARAME760 (assumindo dados similares)
  IF NOT EXISTS (
    SELECT 1 FROM public.mod_estoque_produto 
    WHERE sku = 'ARAME760' AND hub_company_id = v_company_id
  ) THEN
    INSERT INTO public.mod_estoque_produto (
      hub_company_id,
      name,
      sku,
      description,
      stock_quantity,
      min_stock_quantity,
      unit_of_measure,
      price,
      cost,
      unit_price,
      is_active,
      created_at,
      updated_at
    ) VALUES (
      v_company_id,
      'Arame',
      'ARAME760',
      'Arame',
      10, -- Estoque atual (assumido)
      5,  -- Estoque mínimo (assumido)
      'kg', -- Unidade de medida
      15.00, -- Preço de venda (assumido)
      10.00, -- Custo (assumido)
      15.00, -- Preço unitário (assumido)
      true,
      now(),
      now()
    );
  ELSE
    -- Atualizar se já existir
    UPDATE public.mod_estoque_produto
    SET
      name = 'Arame',
      description = 'Arame',
      stock_quantity = 10,
      min_stock_quantity = 5,
      unit_of_measure = 'kg',
      price = 15.00,
      cost = 10.00,
      unit_price = 15.00,
      is_active = true,
      updated_at = now()
    WHERE sku = 'ARAME760' AND hub_company_id = v_company_id;
  END IF;

  -- Log de produtos inseridos
  RAISE NOTICE 'Produtos populados com sucesso na tabela mod_estoque_produto';
END $$;

-- Nota: Não criamos constraint unique em sku porque pode haver SKUs duplicados
-- entre empresas diferentes. A unicidade é garantida por (hub_company_id, sku)

COMMIT;

-- ============================================================================
-- NOTA: Esta migração popula apenas os produtos mencionados (ARAME759952, ARAME760)
-- Se houver mais produtos na tela, adicione-os seguindo o mesmo padrão
-- ============================================================================

