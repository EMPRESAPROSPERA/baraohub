
-- 1) Columns
ALTER TABLE mod_production.order_items
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'aguardando',
  ADD COLUMN IF NOT EXISTS started_at timestamptz,
  ADD COLUMN IF NOT EXISTS finished_at timestamptz,
  ADD COLUMN IF NOT EXISTS assigned_to uuid,
  ADD COLUMN IF NOT EXISTS assigned_to_name text;

-- 2) Recreate function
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
  v_new_item_id uuid;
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
    SET crm_quote_id = COALESCE(crm_quote_id, p_quote_id),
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
      expected_finish_date, payment_terms, created_at, updated_at
    ) VALUES (
      v_quote.hub_company_id,
      'Pedido ' || COALESCE(v_quote.quote_number, p_quote_id::text),
      1, 'aguardando',
      p_quote_id, v_quote.customer_id, v_quote.customer_id,
      v_expected_date, v_quote.payment_terms, now(), now()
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
      INSERT INTO mod_production.order_items (production_order_id, hub_company_id, product_name, product_sku, quantity, unit_price, description, pending_purchase, status)
      VALUES (v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku, COALESCE(v_item.quantity,1), v_item.unit_price, v_item.description::text, v_pending, 'aguardando')
      RETURNING id INTO v_new_item_id;

      INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Conferência do pedido', 1, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Corte', 2, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Montagem', 3, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Lixamento', 4, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Acabamento', 5, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Pintura/Verniz', 6, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Revisão', 7, false),
        (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Qualidade', 8, false);
    END LOOP;
  END IF;

  -- Garantia para itens existentes sem etapas
  FOR v_item IN
    SELECT id, hub_company_id FROM mod_production.order_items oi
    WHERE oi.production_order_id = v_order_id
      AND NOT EXISTS (SELECT 1 FROM mod_production.order_steps s WHERE s.order_item_id = oi.id)
  LOOP
    INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed) VALUES
      (v_order_id, v_item.id, v_item.hub_company_id, 'Conferência do pedido', 1, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Corte', 2, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Montagem', 3, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Lixamento', 4, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Acabamento', 5, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Pintura/Verniz', 6, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Revisão', 7, false),
      (v_order_id, v_item.id, v_item.hub_company_id, 'Qualidade', 8, false);
  END LOOP;

  RETURN v_order_id;
END;
$function$;

-- 3) Backfill
DO $$
DECLARE v_order RECORD; v_item RECORD;
BEGIN
  FOR v_order IN
    SELECT DISTINCT o.id, o.hub_company_id
    FROM mod_production.orders o
    JOIN mod_production.order_steps s ON s.production_order_id = o.id
    WHERE s.order_item_id IS NULL
      AND EXISTS (SELECT 1 FROM mod_production.order_items i WHERE i.production_order_id = o.id)
  LOOP
    DELETE FROM mod_production.order_steps WHERE production_order_id = v_order.id AND order_item_id IS NULL;
    FOR v_item IN
      SELECT id, hub_company_id FROM mod_production.order_items WHERE production_order_id = v_order.id
    LOOP
      INSERT INTO mod_production.order_steps (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Conferência do pedido', 1, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Corte', 2, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Montagem', 3, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Lixamento', 4, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Acabamento', 5, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Pintura/Verniz', 6, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Revisão', 7, false),
        (v_order.id, v_item.id, COALESCE(v_item.hub_company_id, v_order.hub_company_id), 'Qualidade', 8, false);
    END LOOP;
  END LOOP;
END $$;

-- 4) Drop and recreate views
DROP VIEW IF EXISTS public.vw_mod_production_order_items CASCADE;
CREATE VIEW public.vw_mod_production_order_items AS
SELECT id, production_order_id, hub_company_id, product_name, product_sku, quantity,
       unit_price, description, notes, pending_purchase,
       status, started_at, finished_at, assigned_to, assigned_to_name,
       created_at, updated_at
FROM mod_production.order_items;

CREATE OR REPLACE VIEW public.vw_mod_production_order_items_moveis AS
WITH step_agg AS (
  SELECT order_item_id,
         count(*) AS total_steps,
         count(*) FILTER (WHERE is_completed) AS completed_steps,
         count(*) FILTER (WHERE is_completed AND step_order < 8) AS completed_productive_steps
  FROM mod_production.order_steps
  WHERE order_item_id IS NOT NULL
  GROUP BY order_item_id
), next_step AS (
  SELECT DISTINCT ON (order_item_id) order_item_id, step_name AS next_step_name, step_order AS next_step_order
  FROM mod_production.order_steps
  WHERE order_item_id IS NOT NULL AND is_completed = false
  ORDER BY order_item_id, step_order
)
SELECT i.id, i.production_order_id, i.hub_company_id, i.product_name, i.product_sku,
       i.quantity, i.description, i.notes, i.pending_purchase,
       i.status, i.started_at, i.finished_at, i.assigned_to, i.assigned_to_name,
       COALESCE(sa.total_steps, 0) AS total_steps,
       COALESCE(sa.completed_steps, 0) AS completed_steps,
       COALESCE(sa.completed_productive_steps, 0) AS completed_productive_steps,
       ns.next_step_name, ns.next_step_order,
       i.created_at, i.updated_at
FROM mod_production.order_items i
LEFT JOIN step_agg sa ON sa.order_item_id = i.id
LEFT JOIN next_step ns ON ns.order_item_id = i.id;

-- 5) Update steps view to include order_item_id (already had it, but recreate for safety)
CREATE OR REPLACE VIEW public.vw_mod_production_order_steps AS
SELECT id, production_order_id, order_item_id, step_name, step_description,
       vendor_observation, executor_observation, is_completed, completed_at,
       completed_by, assigned_to, step_order, hub_company_id, created_at, updated_at
FROM mod_production.order_steps;
