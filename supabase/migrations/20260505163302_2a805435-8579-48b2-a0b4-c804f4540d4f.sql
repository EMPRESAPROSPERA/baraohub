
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
  -- bloco financeiro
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
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quote % not found', p_quote_id;
  END IF;

  v_marker := '[CRM_QUOTE_V2:' || p_quote_id::text || ']';

  SELECT id INTO v_existing_order_id
  FROM mod_production.orders
  WHERE issue_notes LIKE '%' || v_marker || '%'
  LIMIT 1;

  IF v_existing_order_id IS NOT NULL THEN
    v_order_id := v_existing_order_id;
  ELSE
    INSERT INTO mod_production.orders (
      hub_company_id, product_name, quantity, status, issue_notes, created_at, updated_at
    ) VALUES (
      v_quote.hub_company_id,
      'Pedido ' || COALESCE(v_quote.quote_number, p_quote_id::text),
      1,
      'pending',
      v_marker,
      now(),
      now()
    )
    RETURNING id INTO v_order_id;

    -- Itens com baixa de estoque ou marcação pending_purchase
    FOR v_item IN
      SELECT
        COALESCE(NULLIF(product_name, ''), product_sku, 'Item') AS product_name,
        product_sku,
        product_id,
        quantity,
        unit_price,
        description
      FROM mod_crm.mod_crm_quote_items
      WHERE quote_id = p_quote_id
    LOOP
      v_pending := false;

      IF v_item.product_id IS NOT NULL THEN
        SELECT COALESCE(stock_quantity, 0) INTO v_current_stock
        FROM mod_stock.catalog_items
        WHERE id = v_item.product_id;

        IF v_current_stock IS NULL OR v_current_stock < COALESCE(v_item.quantity, 1) THEN
          v_pending := true;
        ELSE
          UPDATE mod_stock.catalog_items
          SET stock_quantity = stock_quantity - COALESCE(v_item.quantity, 1),
              updated_at = now()
          WHERE id = v_item.product_id;
        END IF;
      END IF;

      INSERT INTO mod_production.order_items (
        production_order_id, hub_company_id, product_name, product_sku,
        quantity, unit_price, description, pending_purchase
      ) VALUES (
        v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku,
        COALESCE(v_item.quantity, 1), v_item.unit_price, v_item.description::text,
        v_pending
      );
    END LOOP;
  END IF;

  -- Bloco financeiro (mantido)
  SELECT count(*) INTO v_fin_existing
  FROM mod_finance.cash_entries
  WHERE source_ref LIKE 'CRM_QUOTE:' || p_quote_id::text || ':%';

  IF v_fin_existing = 0 AND COALESCE(v_quote.amount_total, 0) > 0 THEN
    v_term_name := NULL;
    IF v_quote.payment_terms IS NOT NULL AND v_quote.payment_terms <> '' THEN
      BEGIN
        SELECT name INTO v_term_name FROM mod_finance.payment_terms WHERE id = v_quote.payment_terms::uuid;
      EXCEPTION WHEN others THEN
        v_term_name := v_quote.payment_terms;
      END;
      IF v_term_name IS NULL THEN v_term_name := v_quote.payment_terms; END IF;
    END IF;

    v_term_lower := lower(COALESCE(v_term_name, ''));

    SELECT array_agg(x::int ORDER BY ord) INTO v_days
    FROM (
      SELECT (m[1])::int AS x, ord
      FROM regexp_matches(COALESCE(v_term_name, ''), '(\d+)', 'g') WITH ORDINALITY AS t(m, ord)
    ) s WHERE x > 0;

    IF v_term_lower ~ '(vista|pix|dinheiro|d[ée]bito|cash)' THEN v_days := NULL; END IF;
    v_parts := COALESCE(array_length(v_days, 1), 0);
    IF v_parts = 0 THEN v_parts := 1; v_days := ARRAY[0]; END IF;

    IF v_parts = 1 AND v_days[1] = 0 THEN v_chart_code := '3.1.001'; ELSE v_chart_code := '3.1.002'; END IF;

    SELECT id INTO v_chart_id FROM mod_finance.chart_of_accounts
    WHERE code = v_chart_code AND (hub_company_id = v_quote.hub_company_id OR hub_company_id IS NULL)
    ORDER BY (hub_company_id = v_quote.hub_company_id) DESC NULLS LAST LIMIT 1;

    v_parcel_amount := round(v_quote.amount_total / v_parts, 2);
    v_running := 0;

    FOR v_idx IN 1 .. v_parts LOOP
      DECLARE v_amt numeric;
      BEGIN
        IF v_idx = v_parts THEN v_amt := round(v_quote.amount_total - v_running, 2);
        ELSE v_amt := v_parcel_amount; v_running := v_running + v_amt; END IF;

        INSERT INTO mod_finance.cash_entries (
          type, account, amount, date, status, hub_company_id,
          chart_account_id, source_ref, description, created_at
        ) VALUES (
          'income', 'A receber', v_amt, current_date + (v_days[v_idx] || ' days')::interval,
          'pending', v_quote.hub_company_id, v_chart_id,
          'CRM_QUOTE:' || p_quote_id::text || ':' || v_idx::text,
          'Parcela ' || v_idx || '/' || v_parts || ' do pedido', now()
        );
      END;
    END LOOP;
  END IF;

  RETURN v_order_id;
END;
$function$;
