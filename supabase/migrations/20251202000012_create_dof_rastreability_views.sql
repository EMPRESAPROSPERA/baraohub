-- ============================================================================
-- CRIAR VIEWS DE RASTREABILIDADE DOF
-- Views para consulta de estoque e rastreamento completo
-- ============================================================================

BEGIN;

-- ============================================================================
-- VIEW 1: v_stock_by_dof - Estoque atual por DOF e produto
-- ============================================================================

CREATE OR REPLACE VIEW public.v_stock_by_dof AS
SELECT 
  c.product_id,
  p.name AS product_name,
  p.sku,
  c.dof_lote_id,
  d.dof_number,
  d.color_tag,
  d.entry_date AS dof_entry_date,
  SUM(c.quantity) AS total_quantity,
  SUM(c.remaining_quantity) AS remaining_quantity,
  SUM(c.volume_m3) AS total_volume_m3,
  MIN(c.entry_date) AS first_entry_date,
  MAX(c.entry_date) AS last_entry_date,
  c.hub_company_id
FROM public.mod_erp_stock_dof_cargas c
JOIN public.mod_estoque_produto p ON c.product_id = p.id
JOIN public.mod_erp_stock_dof_lotes d ON c.dof_lote_id = d.id
WHERE c.remaining_quantity > 0
GROUP BY c.product_id, p.name, p.sku, c.dof_lote_id, d.dof_number, d.color_tag, d.entry_date, c.hub_company_id;

COMMENT ON VIEW public.v_stock_by_dof IS 
  'View de estoque atual por DOF e produto. 
   Mostra apenas cargas com remaining_quantity > 0 (disponíveis para saída).
   Útil para consultas rápidas de disponibilidade por DOF.';

-- ============================================================================
-- VIEW 2: v_rastreabilidade_completa - Rastreamento completo DOF → Produto → Saída
-- ============================================================================

CREATE OR REPLACE VIEW public.v_rastreabilidade_completa AS
SELECT 
  d.id AS dof_lote_id,
  d.dof_number,
  d.color_tag,
  d.entry_date AS dof_entry_date,
  d.status AS dof_status,
  c.id AS carga_id,
  c.entry_date AS carga_entry_date,
  p.id AS product_id,
  p.name AS product_name,
  p.sku,
  c.quantity AS carga_quantity,
  c.remaining_quantity AS carga_remaining,
  c.volume_m3 AS carga_volume_m3,
  c.unit_price,
  c.total_price,
  s.id AS saida_id,
  s.exit_date,
  s.quantity AS saida_quantity,
  s.volume_m3 AS saida_volume_m3,
  s.exit_type,
  s.is_manual_allocation,
  s.movement_id,
  s.created_at AS saida_created_at,
  s.created_by AS saida_created_by,
  c.hub_company_id
FROM public.mod_erp_stock_dof_lotes d
JOIN public.mod_erp_stock_dof_cargas c ON d.id = c.dof_lote_id
JOIN public.mod_estoque_produto p ON c.product_id = p.id
LEFT JOIN public.mod_erp_stock_dof_saidas s ON c.id = s.dof_carga_id
ORDER BY d.dof_number, c.entry_date, s.exit_date;

COMMENT ON VIEW public.v_rastreabilidade_completa IS 
  'View de rastreabilidade completa do sistema DOF.
   Mostra todo o fluxo: DOF → Carga → Produto → Saída.
   Útil para relatórios de rastreabilidade e auditoria.
   Inclui tanto cargas com saídas quanto cargas sem saídas (LEFT JOIN).';

-- ============================================================================
-- VIEW 3: v_dof_summary - Resumo por DOF
-- ============================================================================

CREATE OR REPLACE VIEW public.v_dof_summary AS
SELECT 
  d.id AS dof_lote_id,
  d.dof_number,
  d.color_tag,
  d.entry_date,
  d.status,
  d.initial_quantity AS dof_initial_quantity,
  d.current_quantity AS dof_current_quantity,
  d.unit,
  COUNT(DISTINCT c.product_id) AS total_products,
  SUM(c.quantity) AS total_carga_quantity,
  SUM(c.remaining_quantity) AS total_remaining_quantity,
  SUM(c.volume_m3) AS total_volume_m3,
  COUNT(DISTINCT s.id) AS total_saidas,
  SUM(s.quantity) AS total_saida_quantity,
  d.hub_company_id
FROM public.mod_erp_stock_dof_lotes d
LEFT JOIN public.mod_erp_stock_dof_cargas c ON d.id = c.dof_lote_id
LEFT JOIN public.mod_erp_stock_dof_saidas s ON c.id = s.dof_carga_id
GROUP BY d.id, d.dof_number, d.color_tag, d.entry_date, d.status, 
         d.initial_quantity, d.current_quantity, d.unit, d.hub_company_id;

COMMENT ON VIEW public.v_dof_summary IS 
  'View de resumo por lote DOF.
   Mostra estatísticas agregadas: total de produtos, cargas, saídas, quantidades.
   Útil para dashboards e relatórios gerenciais.';

-- ============================================================================
-- VIEW 4: v_product_dof_history - Histórico de DOFs por produto
-- ============================================================================

CREATE OR REPLACE VIEW public.v_product_dof_history AS
SELECT 
  p.id AS product_id,
  p.name AS product_name,
  p.sku,
  d.id AS dof_lote_id,
  d.dof_number,
  d.color_tag,
  c.entry_date,
  c.quantity AS carga_quantity,
  c.remaining_quantity,
  c.volume_m3,
  c.unit_price,
  c.total_price,
  CASE 
    WHEN c.remaining_quantity > 0 THEN 'Disponível'
    WHEN c.remaining_quantity = 0 THEN 'Esgotado'
    ELSE 'Parcial'
  END AS status_carga,
  c.hub_company_id
FROM public.mod_estoque_produto p
JOIN public.mod_erp_stock_dof_cargas c ON p.id = c.product_id
JOIN public.mod_erp_stock_dof_lotes d ON c.dof_lote_id = d.id
ORDER BY p.name, c.entry_date DESC;

COMMENT ON VIEW public.v_product_dof_history IS 
  'View de histórico de DOFs por produto.
   Mostra todos os DOFs que forneceram estoque para cada produto.
   Útil para consultar origem do estoque de um produto específico.';

COMMIT;


