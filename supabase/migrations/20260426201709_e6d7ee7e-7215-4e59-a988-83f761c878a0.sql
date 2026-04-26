
-- View de compatibilidade para as RPCs (não existia antes -> CREATE OR REPLACE OK)
CREATE OR REPLACE VIEW public.mod_erp_stock_dof_cargas
WITH (security_invoker = true) AS
SELECT
  id, dof_lote_id, product_id, quantity, volume_m3,
  unit_price, total_price, remaining_quantity, entry_date,
  hub_company_id, created_at, created_by, updated_at, processing_type
FROM public.legacy_mod_erp_stock_dof_cargas;

-- Views da UI: DROP + CREATE (tipos divergem da definição antiga)
DROP VIEW IF EXISTS public.vw_mod_stock_dof_lotes;
CREATE VIEW public.vw_mod_stock_dof_lotes
WITH (security_invoker = true) AS
SELECT
  id, hub_company_id, supplier_id, dof_number, color_tag, wood_species,
  unit, initial_quantity, current_quantity, entry_date, status,
  dof_file_url, notes, created_at, created_by, updated_at,
  unit_price, total_price, scientific_name, associated_product_type, species_id
FROM public.mod_erp_stock_dof_lotes;

DROP VIEW IF EXISTS public.vw_mod_stock_dof_cargas;
CREATE VIEW public.vw_mod_stock_dof_cargas
WITH (security_invoker = true) AS
SELECT
  id, dof_lote_id, product_id, quantity, volume_m3,
  unit_price, total_price, remaining_quantity, entry_date,
  hub_company_id, created_at, created_by, updated_at,
  NULL::numeric AS length, NULL::numeric AS width, NULL::numeric AS thickness
FROM public.legacy_mod_erp_stock_dof_cargas;

DROP VIEW IF EXISTS public.vw_mod_stock_dof_items;
CREATE VIEW public.vw_mod_stock_dof_items
WITH (security_invoker = true) AS
SELECT
  id, dof_lote_id, product_id, quantity, volume_m3,
  unit_price, total_price, remaining_quantity, entry_date,
  hub_company_id, created_at, created_by, updated_at,
  NULL::numeric AS length, NULL::numeric AS width, NULL::numeric AS thickness
FROM public.legacy_mod_erp_stock_dof_cargas;

DROP VIEW IF EXISTS public.vw_mod_stock_dof_files;
CREATE VIEW public.vw_mod_stock_dof_files
WITH (security_invoker = true) AS
SELECT id, dof_lote_id, file_type, file_url, file_name, uploaded_at, uploaded_by
FROM public.mod_erp_stock_dof_files;

CREATE OR REPLACE VIEW public.v_stock_by_dof
WITH (security_invoker = true) AS
SELECT
  c.product_id,
  COALESCE(p.name, '') AS product_name,
  COALESCE(p.sku, '')  AS sku,
  c.dof_lote_id,
  l.dof_number,
  l.color_tag,
  l.entry_date AS dof_entry_date,
  SUM(c.quantity)::numeric              AS total_quantity,
  SUM(c.remaining_quantity)::numeric    AS remaining_quantity,
  SUM(COALESCE(c.volume_m3,0))::numeric AS total_volume_m3,
  MIN(c.entry_date) AS first_entry_date,
  MAX(c.entry_date) AS last_entry_date,
  c.hub_company_id
FROM public.legacy_mod_erp_stock_dof_cargas c
JOIN public.mod_erp_stock_dof_lotes l ON l.id = c.dof_lote_id
LEFT JOIN public.vw_mod_stock_catalog_items p ON p.id = c.product_id
GROUP BY c.product_id, p.name, p.sku, c.dof_lote_id, l.dof_number, l.color_tag, l.entry_date, c.hub_company_id;

REVOKE ALL ON public.mod_erp_stock_dof_cargas FROM anon;
REVOKE ALL ON public.vw_mod_stock_dof_lotes  FROM anon;
REVOKE ALL ON public.vw_mod_stock_dof_cargas FROM anon;
REVOKE ALL ON public.vw_mod_stock_dof_items  FROM anon;
REVOKE ALL ON public.vw_mod_stock_dof_files  FROM anon;
REVOKE ALL ON public.v_stock_by_dof          FROM anon;

GRANT SELECT ON public.mod_erp_stock_dof_cargas TO authenticated;
GRANT SELECT ON public.vw_mod_stock_dof_lotes  TO authenticated;
GRANT SELECT ON public.vw_mod_stock_dof_cargas TO authenticated;
GRANT SELECT ON public.vw_mod_stock_dof_items  TO authenticated;
GRANT SELECT ON public.vw_mod_stock_dof_files  TO authenticated;
GRANT SELECT ON public.v_stock_by_dof          TO authenticated;
