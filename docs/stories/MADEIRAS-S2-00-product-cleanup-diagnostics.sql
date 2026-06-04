-- MADEIRAS-S2-00
-- Diagnostico somente leitura para classificar produtos de teste da Barao das Madeiras.
-- Substitua :madeiras_company_id pelo UUID confirmado em dados reais.

WITH target_company AS (
  SELECT
    id,
    code,
    name,
    trade_name,
    legal_name,
    status
  FROM vw_core_hub_companies
  WHERE id = :madeiras_company_id
),
madeiras_products AS (
  SELECT
    ci.id,
    ci.hub_company_id,
    ci.sku,
    ci.name,
    ci.is_active,
    ci.is_wood,
    ci.dof_required,
    ci.species_id,
    ci.unit_of_measure,
    ci.uom_code,
    ci.commercial_unit,
    ci.stock_quantity,
    ci.cost_price,
    ci.sale_price
  FROM vw_mod_stock_catalog_items ci
  JOIN target_company tc ON tc.id = ci.hub_company_id
),
reference_counts AS (
  SELECT
    p.id AS product_id,
    (
      SELECT count(*)
      FROM vw_mod_stock_movements sm
      WHERE sm.product_id = p.id
        AND sm.hub_company_id = p.hub_company_id
    ) AS stock_movement_count,
    (
      SELECT count(*)
      FROM vw_mod_stock_dimension_balances b
      WHERE b.product_id = p.id
        AND b.hub_company_id = p.hub_company_id
    ) AS dimension_balance_count,
    (
      SELECT count(*)
      FROM vw_mod_stock_dof_items di
      WHERE di.product_id = p.id
        AND di.hub_company_id = p.hub_company_id
    ) AS dof_item_count,
    (
      SELECT count(*)
      FROM vw_mod_crm_quote_items qi
      LEFT JOIN vw_mod_crm_proposals q ON q.id = qi.quote_id
      WHERE qi.product_id = p.id
        AND coalesce(q.hub_company_id, p.hub_company_id) = p.hub_company_id
    ) AS quote_item_count,
    (
      SELECT count(*)
      FROM mod_stock.product_variations pv
      WHERE pv.product_id = p.id
    ) AS variation_count,
    (
      SELECT count(*)
      FROM mod_stock.product_variation_lengths pvl
      WHERE pvl.product_id = p.id
    ) AS variation_length_count,
    (
      SELECT count(*)
      FROM mod_stock.catalog_item_categories cic
      WHERE cic.catalog_item_id = p.id
    ) AS category_link_count,
    (
      SELECT count(*)
      FROM mod_stock.catalog_item_measurements cim
      WHERE cim.catalog_item_id = p.id
    ) AS measurement_link_count
  FROM madeiras_products p
)
SELECT
  p.id,
  p.sku,
  p.name,
  p.is_active,
  p.is_wood,
  p.dof_required,
  p.species_id,
  p.unit_of_measure,
  p.uom_code,
  p.commercial_unit,
  p.stock_quantity,
  p.cost_price,
  p.sale_price,
  rc.stock_movement_count,
  rc.dimension_balance_count,
  rc.dof_item_count,
  rc.quote_item_count,
  rc.variation_count,
  rc.variation_length_count,
  rc.category_link_count,
  rc.measurement_link_count,
  CASE
    WHEN
      rc.stock_movement_count = 0
      AND rc.dimension_balance_count = 0
      AND rc.dof_item_count = 0
      AND rc.quote_item_count = 0
      AND rc.variation_count = 0
      AND rc.variation_length_count = 0
      AND rc.category_link_count = 0
      AND rc.measurement_link_count = 0
    THEN 'APAGAR FUTURAMENTE'
    WHEN
      (p.is_wood = false AND p.dof_required = true)
      OR (p.is_wood = true AND p.species_id IS NULL)
      OR coalesce(p.unit_of_measure, p.uom_code, p.commercial_unit) IS NULL
    THEN 'CORRIGIR MANUALMENTE'
    WHEN
      rc.dof_item_count > 0
      OR rc.stock_movement_count > 0
      OR rc.dimension_balance_count > 0
      OR rc.quote_item_count > 0
    THEN 'NAO TOCAR'
    ELSE 'INATIVAR FUTURAMENTE'
  END AS cleanup_classification
FROM madeiras_products p
JOIN reference_counts rc ON rc.product_id = p.id
ORDER BY cleanup_classification, p.name, p.sku;

SELECT
  table_schema,
  table_name,
  column_name
FROM information_schema.columns
WHERE column_name IN ('product_id', 'catalog_item_id', 'item_id')
  AND table_schema IN (
    'mod_stock',
    'mod_crm',
    'mod_comercial',
    'mod_production',
    'mod_finance',
    'mod_logistics',
    'public'
  )
ORDER BY table_schema, table_name, column_name;
