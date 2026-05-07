
-- ============================================================
-- 0. Coluna não-FK para CRM quote
-- ============================================================
ALTER TABLE mod_production.orders ADD COLUMN IF NOT EXISTS crm_quote_id uuid;
CREATE INDEX IF NOT EXISTS idx_orders_crm_quote_id ON mod_production.orders(crm_quote_id);

-- ============================================================
-- 1. RPC enriquecida
-- ============================================================
CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_crm', 'mod_production', 'mod_finance', 'mod_stock'
AS $function$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_marker text;
  v_order_id uuid;
  v_existing_order_id uuid;
  v_current_stock numeric;
  v_pending boolean;
  v_expected_date date;
  v_term_name text;
  v_days int[];
  v_parts int;
  v_idx int;
  v_parcel_amount numeric;
  v_running numeric := 0;
  v_chart_id uuid;
  v_chart_code text;
  v_fin_existing integer;
  v_term_lower text;
BEGIN
  SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quote % not found', p_quote_id; END IF;

  v_marker := '[CRM_QUOTE_V2:' || p_quote_id::text || ']';

  SELECT id INTO v_existing_order_id FROM mod_production.orders WHERE crm_quote_id = p_quote_id LIMIT 1;
  IF v_existing_order_id IS NULL THEN
    SELECT id INTO v_existing_order_id FROM mod_production.orders WHERE issue_notes LIKE '%' || v_marker || '%' LIMIT 1;
  END IF;

  v_expected_date := COALESCE(v_quote.delivery_forecast, (v_quote.created_at::date + INTERVAL '15 days')::date);

  IF v_existing_order_id IS NOT NULL THEN
    v_order_id := v_existing_order_id;
    UPDATE mod_production.orders
    SET
      crm_quote_id = COALESCE(crm_quote_id, p_quote_id),
      customer_id = COALESCE(customer_id, v_quote.customer_id),
      mod_customer_id = COALESCE(mod_customer_id, v_quote.customer_id),
      expected_finish_date = COALESCE(expected_finish_date, v_expected_date),
      payment_terms = COALESCE(payment_terms, v_quote.payment_terms),
      issue_notes = NULLIF(regexp_replace(COALESCE(issue_notes,''), '\[CRM_QUOTE_V2:[^\]]+\]', '', 'g'), ''),
      updated_at = now()
    WHERE id = v_order_id;
  ELSE
    INSERT INTO mod_production.orders (
      hub_company_id, product_name, quantity, status,
      crm_quote_id, customer_id, mod_customer_id,
      expected_finish_date, payment_terms,
      created_at, updated_at
    ) VALUES (
      v_quote.hub_company_id,
      'Pedido ' || COALESCE(v_quote.quote_number, p_quote_id::text),
      1, 'aguardando',
      p_quote_id, v_quote.customer_id, v_quote.customer_id,
      v_expected_date, v_quote.payment_terms,
      now(), now()
    ) RETURNING id INTO v_order_id;

    FOR v_item IN
      SELECT COALESCE(NULLIF(product_name,''), product_sku, 'Item') AS product_name,
             product_sku, product_id, quantity, unit_price, description
      FROM mod_crm.mod_crm_quote_items WHERE quote_id = p_quote_id
    LOOP
      v_pending := false;
      IF v_item.product_id IS NOT NULL THEN
        SELECT COALESCE(stock_quantity,0) INTO v_current_stock FROM mod_stock.catalog_items WHERE id = v_item.product_id;
        IF v_current_stock IS NULL OR v_current_stock < COALESCE(v_item.quantity,1) THEN
          v_pending := true;
        ELSE
          UPDATE mod_stock.catalog_items SET stock_quantity = stock_quantity - COALESCE(v_item.quantity,1), updated_at = now() WHERE id = v_item.product_id;
        END IF;
      END IF;
      INSERT INTO mod_production.order_items (production_order_id, hub_company_id, product_name, product_sku, quantity, unit_price, description, pending_purchase)
      VALUES (v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku, COALESCE(v_item.quantity,1), v_item.unit_price, v_item.description::text, v_pending);
    END LOOP;
  END IF;

  -- Etapas padrão (idempotente)
  IF NOT EXISTS (SELECT 1 FROM mod_production.order_steps WHERE production_order_id = v_order_id) THEN
    INSERT INTO mod_production.order_steps (production_order_id, hub_company_id, step_name, step_order, is_completed) VALUES
      (v_order_id, v_quote.hub_company_id, 'Conferência do pedido', 1, false),
      (v_order_id, v_quote.hub_company_id, 'Corte', 2, false),
      (v_order_id, v_quote.hub_company_id, 'Montagem', 3, false),
      (v_order_id, v_quote.hub_company_id, 'Lixamento', 4, false),
      (v_order_id, v_quote.hub_company_id, 'Acabamento', 5, false),
      (v_order_id, v_quote.hub_company_id, 'Pintura/Verniz', 6, false),
      (v_order_id, v_quote.hub_company_id, 'Revisão', 7, false),
      (v_order_id, v_quote.hub_company_id, 'Qualidade', 8, false);
  END IF;

  -- Bloco financeiro
  SELECT count(*) INTO v_fin_existing FROM mod_finance.cash_entries WHERE source_ref LIKE 'CRM_QUOTE:' || p_quote_id::text || ':%';
  IF v_fin_existing = 0 AND COALESCE(v_quote.amount_total,0) > 0 THEN
    v_term_name := NULL;
    IF v_quote.payment_terms IS NOT NULL AND v_quote.payment_terms <> '' THEN
      BEGIN SELECT name INTO v_term_name FROM mod_finance.payment_terms WHERE id = v_quote.payment_terms::uuid;
      EXCEPTION WHEN others THEN v_term_name := v_quote.payment_terms; END;
      IF v_term_name IS NULL THEN v_term_name := v_quote.payment_terms; END IF;
    END IF;
    v_term_lower := lower(COALESCE(v_term_name,''));
    SELECT array_agg(x::int ORDER BY ord) INTO v_days FROM (
      SELECT (m[1])::int AS x, ord FROM regexp_matches(COALESCE(v_term_name,''), '(\d+)', 'g') WITH ORDINALITY AS t(m, ord)
    ) s WHERE x > 0;
    IF v_term_lower ~ '(vista|pix|dinheiro|d[ée]bito|cash)' THEN v_days := NULL; END IF;
    v_parts := COALESCE(array_length(v_days,1),0);
    IF v_parts = 0 THEN v_parts := 1; v_days := ARRAY[0]; END IF;
    IF v_parts = 1 AND v_days[1] = 0 THEN v_chart_code := '3.1.001'; ELSE v_chart_code := '3.1.002'; END IF;
    SELECT id INTO v_chart_id FROM mod_finance.chart_of_accounts
    WHERE code = v_chart_code AND (hub_company_id = v_quote.hub_company_id OR hub_company_id IS NULL)
    ORDER BY (hub_company_id = v_quote.hub_company_id) DESC NULLS LAST LIMIT 1;
    v_parcel_amount := round(v_quote.amount_total / v_parts, 2);
    v_running := 0;
    FOR v_idx IN 1 .. v_parts LOOP
      IF v_idx = v_parts THEN v_parcel_amount := v_quote.amount_total - v_running; END IF;
      v_running := v_running + v_parcel_amount;
      INSERT INTO mod_finance.cash_entries (hub_company_id, entry_type, status, amount, due_date, description, chart_of_account_id, source_ref, created_at, updated_at)
      VALUES (v_quote.hub_company_id, 'income', 'pending', v_parcel_amount,
        (v_quote.created_at::date + (v_days[v_idx] || ' days')::interval)::date,
        'Recebimento orçamento ' || COALESCE(v_quote.quote_number, p_quote_id::text) || ' parcela ' || v_idx || '/' || v_parts,
        v_chart_id, 'CRM_QUOTE:' || p_quote_id::text || ':' || v_idx, now(), now());
    END LOOP;
  END IF;

  RETURN v_order_id;
END;
$function$;

-- ============================================================
-- 2. Backfill OS legadas
-- ============================================================
DO $$
DECLARE
  o RECORD; v_quote_id uuid; v_quote RECORD;
BEGIN
  FOR o IN SELECT id, issue_notes, crm_quote_id, hub_company_id FROM mod_production.orders
           WHERE issue_notes LIKE '%[CRM_QUOTE_V2:%' OR crm_quote_id IS NULL
  LOOP
    v_quote_id := o.crm_quote_id;
    IF v_quote_id IS NULL THEN
      v_quote_id := (regexp_match(o.issue_notes, '\[CRM_QUOTE_V2:([0-9a-f-]{36})\]'))[1]::uuid;
    END IF;
    IF v_quote_id IS NULL THEN CONTINUE; END IF;
    SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = v_quote_id;
    IF NOT FOUND THEN CONTINUE; END IF;

    UPDATE mod_production.orders SET
      crm_quote_id = COALESCE(crm_quote_id, v_quote_id),
      customer_id = COALESCE(customer_id, v_quote.customer_id),
      mod_customer_id = COALESCE(mod_customer_id, v_quote.customer_id),
      expected_finish_date = COALESCE(expected_finish_date, v_quote.delivery_forecast, (v_quote.created_at::date + INTERVAL '15 days')::date),
      payment_terms = COALESCE(payment_terms, v_quote.payment_terms),
      issue_notes = NULLIF(regexp_replace(COALESCE(issue_notes,''), '\[CRM_QUOTE_V2:[^\]]+\]', '', 'g'), ''),
      updated_at = now()
    WHERE id = o.id;

    IF NOT EXISTS (SELECT 1 FROM mod_production.order_steps WHERE production_order_id = o.id) THEN
      INSERT INTO mod_production.order_steps (production_order_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (o.id, o.hub_company_id, 'Conferência do pedido', 1, false),
        (o.id, o.hub_company_id, 'Corte', 2, false),
        (o.id, o.hub_company_id, 'Montagem', 3, false),
        (o.id, o.hub_company_id, 'Lixamento', 4, false),
        (o.id, o.hub_company_id, 'Acabamento', 5, false),
        (o.id, o.hub_company_id, 'Pintura/Verniz', 6, false),
        (o.id, o.hub_company_id, 'Revisão', 7, false),
        (o.id, o.hub_company_id, 'Qualidade', 8, false);
    END IF;
  END LOOP;
END $$;

-- ============================================================
-- 3. View operacional Móveis
-- ============================================================
DROP VIEW IF EXISTS public.vw_mod_production_orders_moveis;

CREATE VIEW public.vw_mod_production_orders_moveis AS
WITH item_agg AS (
  SELECT oi.production_order_id,
    (array_agg(oi.product_name ORDER BY oi.created_at))[1] AS item_name,
    (array_agg(oi.product_sku ORDER BY oi.created_at))[1] AS item_sku,
    (array_agg(oi.description ORDER BY oi.created_at))[1] AS item_description_raw,
    SUM(oi.quantity) AS item_quantity,
    count(*) AS item_count
  FROM mod_production.order_items oi GROUP BY oi.production_order_id
),
next_step AS (
  SELECT DISTINCT ON (production_order_id)
    production_order_id, step_name AS current_step_name, step_order AS current_step_order, assigned_to AS current_step_assigned_to
  FROM mod_production.order_steps WHERE is_completed = false
  ORDER BY production_order_id, step_order ASC
),
step_stats AS (
  SELECT production_order_id,
    count(*) AS total_steps,
    count(*) FILTER (WHERE is_completed) AS completed_steps,
    count(*) FILTER (WHERE is_completed AND step_order < 8) AS completed_productive_steps
  FROM mod_production.order_steps GROUP BY production_order_id
)
SELECT
  o.id, o.hub_company_id, o.status,
  o.crm_quote_id, o.customer_id, o.mod_customer_id, o.mod_quote_id,
  o.expected_finish_date, o.production_started_at, o.production_paused_at, o.production_finished_at,
  o.total_pause_time_minutes, o.dof_lote_id, o.dof_number, o.dof_color_tag, o.payment_terms,
  CASE WHEN COALESCE(o.issue_notes,'') ~ '^\s*\[CRM_QUOTE' THEN NULL
       ELSE NULLIF(regexp_replace(COALESCE(o.issue_notes,''), '\[CRM_QUOTE_V2:[^\]]+\]', '', 'g'), '') END AS issue_notes,
  o.created_at, o.updated_at,
  q.quote_number, q.order_number,
  c.name AS customer_name, c.phone AS customer_phone, c.full_address AS customer_full_address,
  c.street_type, c.street_name, c.number AS customer_address_number,
  c.neighborhood AS customer_neighborhood, c.city AS customer_city, c.state AS customer_state, c.zip_code AS customer_zip_code,
  ia.item_name, ia.item_sku, ia.item_description_raw, ia.item_quantity, ia.item_count,
  ns.current_step_name, ns.current_step_order, ns.current_step_assigned_to,
  TRIM(CONCAT(p_step.first_name, ' ', p_step.last_name)) AS current_step_responsible_name,
  TRIM(CONCAT(p_op.first_name, ' ', p_op.last_name)) AS responsible_name,
  o.assigned_operator AS responsible_id,
  COALESCE(s.total_steps,0) AS total_steps,
  COALESCE(s.completed_steps,0) AS completed_steps,
  COALESCE(s.completed_productive_steps,0) AS completed_productive_steps
FROM mod_production.orders o
LEFT JOIN mod_crm.mod_crm_quotes q ON q.id = o.crm_quote_id
LEFT JOIN public.vw_mod_crm_customers c ON c.id = COALESCE(o.mod_customer_id, o.customer_id, q.customer_id)
LEFT JOIN item_agg ia ON ia.production_order_id = o.id
LEFT JOIN next_step ns ON ns.production_order_id = o.id
LEFT JOIN step_stats s ON s.production_order_id = o.id
LEFT JOIN core.profiles p_step ON p_step.user_id = ns.current_step_assigned_to
LEFT JOIN core.profiles p_op ON p_op.user_id = o.assigned_operator;

GRANT SELECT ON public.vw_mod_production_orders_moveis TO authenticated, anon;
