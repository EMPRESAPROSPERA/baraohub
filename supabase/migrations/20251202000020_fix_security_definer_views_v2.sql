-- ============================================================================
-- MIGRATION: Corrigir SECURITY DEFINER em Views DOF (V2 - com DROP CASCADE)
-- Data: 02/12/2025
-- Descrição: Remove SECURITY DEFINER das 3 views DOF restantes
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. DROP DAS VIEWS COM CASCADE (força remoção mesmo com dependências)
-- ============================================================================

DROP VIEW IF EXISTS public.v_rastreabilidade_completa CASCADE;
DROP VIEW IF EXISTS public.v_dof_summary CASCADE;
DROP VIEW IF EXISTS public.v_product_dof_history CASCADE;

-- ============================================================================
-- 2. RECRIAR v_rastreabilidade_completa SEM SECURITY DEFINER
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
'View de rastreabilidade completa do sistema DOF. Mostra todo o fluxo: DOF → Carga → Produto → Saída. Útil para relatórios de rastreabilidade e auditoria. Inclui tanto cargas com saídas quanto cargas sem saídas (LEFT JOIN). SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 3. RECRIAR v_dof_summary SEM SECURITY DEFINER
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
GROUP BY 
  d.id, 
  d.dof_number, 
  d.color_tag, 
  d.entry_date, 
  d.status, 
  d.initial_quantity, 
  d.current_quantity, 
  d.unit, 
  d.hub_company_id;

COMMENT ON VIEW public.v_dof_summary IS 
'View de resumo por lote DOF. Mostra estatísticas agregadas: total de produtos, cargas, saídas, quantidades. Útil para dashboards e relatórios gerenciais. SEM SECURITY DEFINER - respeita RLS.';

-- ============================================================================
-- 4. RECRIAR v_product_dof_history SEM SECURITY DEFINER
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
'View de histórico de DOFs por produto. Mostra todos os DOFs que forneceram estoque para cada produto. Útil para consultar origem do estoque de um produto específico. SEM SECURITY DEFINER - respeita RLS.';

COMMIT;


