-- ============================================================================
-- CRIAR FUNÇÃO fn_process_dof_saida
-- Processar saída de produto com alocação automática ou manual
-- ============================================================================

BEGIN;

-- ============================================================================
-- FUNÇÃO: fn_process_dof_saida
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_process_dof_saida(
  p_product_id UUID,
  p_quantity NUMERIC,
  p_exit_type TEXT,
  p_exit_date DATE,
  p_hub_company_id UUID,
  p_created_by UUID,
  p_notes TEXT DEFAULT NULL,
  p_manual_carga_ids UUID[] DEFAULT NULL,
  p_movement_id UUID DEFAULT NULL
)
RETURNS TABLE (
  saida_id UUID,
  carga_id UUID,
  quantity_allocated NUMERIC
) 
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_remaining_qty NUMERIC := p_quantity;
  v_carga RECORD;
  v_allocated_qty NUMERIC;
  v_saida_id UUID;
  v_volume_m3 NUMERIC;
  v_product_length NUMERIC;
  v_product_width NUMERIC;
  v_product_thickness NUMERIC;
BEGIN
  -- Buscar dimensões do produto para calcular volume
  SELECT 
    COALESCE((dimensions->>'length')::NUMERIC, 1) AS length,
    COALESCE((dimensions->>'width')::NUMERIC, 0.1) AS width,
    COALESCE((dimensions->>'thickness')::NUMERIC, 0.1) AS thickness
  INTO v_product_length, v_product_width, v_product_thickness
  FROM mod_estoque_produto
  WHERE id = p_product_id;
  
  -- Se manual, usar cargas especificadas
  IF p_manual_carga_ids IS NOT NULL AND array_length(p_manual_carga_ids, 1) > 0 THEN
    FOR v_carga IN 
      SELECT id, remaining_quantity, entry_date 
      FROM mod_erp_stock_dof_cargas
      WHERE id = ANY(p_manual_carga_ids)
        AND product_id = p_product_id
        AND hub_company_id = p_hub_company_id
        AND remaining_quantity > 0
      ORDER BY entry_date ASC
    LOOP
      EXIT WHEN v_remaining_qty <= 0;
      
      -- Calcular quantidade a alocar (mínimo entre disponível e necessário)
      v_allocated_qty := LEAST(v_carga.remaining_quantity, v_remaining_qty);
      
      -- Calcular volume alocado
      v_volume_m3 := v_allocated_qty * v_product_length * (v_product_width / 100) * (v_product_thickness / 100);
      
      -- Criar saída
      INSERT INTO mod_erp_stock_dof_saidas (
        dof_carga_id, product_id, movement_id, quantity, volume_m3,
        exit_type, is_manual_allocation, notes, exit_date,
        hub_company_id, created_by
      ) VALUES (
        v_carga.id, p_product_id, p_movement_id, v_allocated_qty, v_volume_m3,
        p_exit_type, true, p_notes, p_exit_date,
        p_hub_company_id, p_created_by
      ) RETURNING id INTO v_saida_id;
      
      -- Atualizar remaining_quantity
      UPDATE mod_erp_stock_dof_cargas
      SET remaining_quantity = remaining_quantity - v_allocated_qty,
          updated_at = now()
      WHERE id = v_carga.id;
      
      v_remaining_qty := v_remaining_qty - v_allocated_qty;
      
      RETURN QUERY SELECT v_saida_id, v_carga.id, v_allocated_qty;
    END LOOP;
  ELSE
    -- Automático (FIFO)
    FOR v_carga IN 
      SELECT * FROM fn_get_next_dof_carga_fifo(p_product_id, p_quantity, p_hub_company_id)
    LOOP
      EXIT WHEN v_remaining_qty <= 0;
      
      v_allocated_qty := LEAST(v_carga.remaining_qty, v_remaining_qty);
      
      -- Calcular volume alocado
      v_volume_m3 := v_allocated_qty * v_product_length * (v_product_width / 100) * (v_product_thickness / 100);
      
      INSERT INTO mod_erp_stock_dof_saidas (
        dof_carga_id, product_id, movement_id, quantity, volume_m3,
        exit_type, is_manual_allocation, notes, exit_date,
        hub_company_id, created_by
      ) VALUES (
        v_carga.carga_id, p_product_id, p_movement_id, v_allocated_qty, v_volume_m3,
        p_exit_type, false, p_notes, p_exit_date,
        p_hub_company_id, p_created_by
      ) RETURNING id INTO v_saida_id;
      
      UPDATE mod_erp_stock_dof_cargas
      SET remaining_quantity = remaining_quantity - v_allocated_qty,
          updated_at = now()
      WHERE id = v_carga.carga_id;
      
      v_remaining_qty := v_remaining_qty - v_allocated_qty;
      
      RETURN QUERY SELECT v_saida_id, v_carga.carga_id, v_allocated_qty;
    END LOOP;
  END IF;
  
  -- Verificar se conseguiu alocar tudo
  IF v_remaining_qty > 0 THEN
    RAISE EXCEPTION 'Quantidade insuficiente em cargas DOF. Faltam % unidades para alocar.', v_remaining_qty
      USING HINT = 'Verifique se há cargas DOF disponíveis para este produto.';
  END IF;
END;
$$;

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON FUNCTION fn_process_dof_saida(UUID, NUMERIC, TEXT, DATE, UUID, UUID, TEXT, UUID[], UUID) IS 
  'Processa saída de produto com rastreabilidade DOF.
   Pode usar alocação automática (FIFO) ou manual (cargas específicas).
   Parâmetros:
   - p_product_id: ID do produto
   - p_quantity: Quantidade a sair
   - p_exit_type: Tipo de saída (venda, transferencia, ajuste, perda, producao)
   - p_exit_date: Data da saída
   - p_hub_company_id: ID da empresa
   - p_created_by: ID do usuário que criou
   - p_notes: Observações (opcional)
   - p_manual_carga_ids: Array de IDs de cargas específicas (opcional, para alocação manual)
   - p_movement_id: ID da movimentação de estoque relacionada (opcional)
   Retorna: Lista de saídas criadas com ID, carga e quantidade alocada';

COMMIT;


