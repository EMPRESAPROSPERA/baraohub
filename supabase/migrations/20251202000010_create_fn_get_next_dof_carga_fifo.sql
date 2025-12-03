-- ============================================================================
-- CRIAR FUNÇÃO fn_get_next_dof_carga_fifo
-- Determinar automaticamente de qual carga DOF sair (FIFO)
-- ============================================================================

BEGIN;

-- ============================================================================
-- FUNÇÃO: fn_get_next_dof_carga_fifo
-- ============================================================================

CREATE OR REPLACE FUNCTION fn_get_next_dof_carga_fifo(
  p_product_id UUID,
  p_quantity_needed NUMERIC,
  p_hub_company_id UUID
)
RETURNS TABLE (
  carga_id UUID,
  remaining_qty NUMERIC,
  entry_date DATE,
  dof_number TEXT,
  dof_lote_id UUID,
  color_tag TEXT
) 
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id AS carga_id,
    c.remaining_quantity AS remaining_qty,
    c.entry_date,
    d.dof_number,
    d.id AS dof_lote_id,
    d.color_tag
  FROM mod_erp_stock_dof_cargas c
  JOIN mod_erp_stock_dof_lotes d ON c.dof_lote_id = d.id
  WHERE c.product_id = p_product_id
    AND c.hub_company_id = p_hub_company_id
    AND c.remaining_quantity > 0
    AND d.status = 'ativo'  -- Apenas DOFs ativos
  ORDER BY c.entry_date ASC, c.created_at ASC;
END;
$$;

-- ============================================================================
-- COMENTÁRIOS
-- ============================================================================

COMMENT ON FUNCTION fn_get_next_dof_carga_fifo(UUID, NUMERIC, UUID) IS 
  'Retorna cargas DOF disponíveis para um produto em ordem FIFO (First In, First Out).
   Usado para alocação automática de saídas de estoque.
   Parâmetros:
   - p_product_id: ID do produto
   - p_quantity_needed: Quantidade necessária (não usado no filtro, apenas informativo)
   - p_hub_company_id: ID da empresa
   Retorna: Lista de cargas ordenadas por data de entrada (mais antiga primeiro)';

COMMIT;


