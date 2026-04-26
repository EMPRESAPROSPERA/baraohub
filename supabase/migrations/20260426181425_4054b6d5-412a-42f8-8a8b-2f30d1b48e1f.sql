CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_crm, mod_production, mod_finance
AS $$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_count integer := 0;
  v_marker text;
  v_existing integer;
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
  -- Carrega o quote (CRM)
  SELECT * INTO v_quote
  FROM mod_crm.mod_crm_quotes
  WHERE id = p_quote_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quote % not found', p_quote_id;
  END IF;

  v_marker := '[CRM_QUOTE:' || p_quote_id::text || ']';

  -- Idempotência das OS
  SELECT count(*) INTO v_existing
  FROM mod_production.orders
  WHERE issue_notes LIKE '%' || v_marker || '%';

  IF v_existing = 0 THEN
    FOR v_item IN
      SELECT
        COALESCE(NULLIF(product_name, ''), product_sku, 'Item') AS product_name,
        quantity,
        description
      FROM mod_crm.mod_crm_quote_items
      WHERE quote_id = p_quote_id
    LOOP
      INSERT INTO mod_production.orders (
        hub_company_id,
        product_name,
        quantity,
        status,
        issue_notes,
        created_at,
        updated_at
      ) VALUES (
        v_quote.hub_company_id,
        v_item.product_name,
        COALESCE(v_item.quantity, 1),
        'pending',
        v_marker || ' ' || COALESCE(v_item.description::text, ''),
        now(),
        now()
      );
      v_count := v_count + 1;
    END LOOP;
  END IF;

  ----------------------------------------------------------------
  -- BLOCO FINANCEIRO: cria parcelas em mod_finance.cash_entries
  ----------------------------------------------------------------

  -- Idempotência financeira
  SELECT count(*) INTO v_fin_existing
  FROM mod_finance.cash_entries
  WHERE source_ref LIKE 'CRM_QUOTE:' || p_quote_id::text || ':%';

  IF v_fin_existing = 0 AND COALESCE(v_quote.amount_total, 0) > 0 THEN
    -- Resolve nome do termo de pagamento
    v_term_name := NULL;
    IF v_quote.payment_terms IS NOT NULL AND v_quote.payment_terms <> '' THEN
      BEGIN
        SELECT name INTO v_term_name
        FROM mod_finance.payment_terms
        WHERE id = v_quote.payment_terms::uuid;
      EXCEPTION WHEN others THEN
        v_term_name := v_quote.payment_terms; -- texto livre
      END;
      IF v_term_name IS NULL THEN
        v_term_name := v_quote.payment_terms;
      END IF;
    END IF;

    v_term_lower := lower(COALESCE(v_term_name, ''));

    -- Extrai sequência de dias (ex.: "30/60/90", "30 60 90", "30,60,90")
    SELECT array_agg(x::int ORDER BY ord)
    INTO v_days
    FROM (
      SELECT (m[1])::int AS x, ord
      FROM regexp_matches(COALESCE(v_term_name, ''), '(\d+)', 'g')
        WITH ORDINALITY AS t(m, ord)
    ) s
    WHERE x > 0;

    -- Heurística "à vista"
    IF v_term_lower ~ '(vista|pix|dinheiro|d[ée]bito|cash)' THEN
      v_days := NULL;
    END IF;

    v_parts := COALESCE(array_length(v_days, 1), 0);
    IF v_parts = 0 THEN
      v_parts := 1;
      v_days := ARRAY[0];
    END IF;

    -- Mapeia conta contábil
    IF v_parts = 1 AND v_days[1] = 0 THEN
      v_chart_code := '3.1.001'; -- Vendas à Vista
    ELSE
      v_chart_code := '3.1.002'; -- Vendas a Prazo
    END IF;

    SELECT id INTO v_chart_id
    FROM mod_finance.chart_of_accounts
    WHERE code = v_chart_code
      AND (hub_company_id = v_quote.hub_company_id OR hub_company_id IS NULL)
    ORDER BY (hub_company_id = v_quote.hub_company_id) DESC NULLS LAST
    LIMIT 1;

    -- Cria parcelas
    v_parcel_amount := round(v_quote.amount_total / v_parts, 2);
    v_running := 0;

    FOR v_idx IN 1 .. v_parts LOOP
      DECLARE
        v_amt numeric;
      BEGIN
        IF v_idx = v_parts THEN
          v_amt := round(v_quote.amount_total - v_running, 2);
        ELSE
          v_amt := v_parcel_amount;
          v_running := v_running + v_amt;
        END IF;

        INSERT INTO mod_finance.cash_entries (
          type,
          account,
          amount,
          date,
          status,
          chart_account_id,
          customer_supplier_id,
          payment_method_id,
          hub_company_id,
          description,
          source_ref,
          document_number
        ) VALUES (
          'receita',
          'Vendas',
          v_amt,
          CURRENT_DATE + (v_days[v_idx] || ' days')::interval,
          'pendente',
          v_chart_id,
          v_quote.customer_id,
          v_quote.payment_method_id,
          v_quote.hub_company_id,
          'Pedido ' || COALESCE(v_quote.order_number, v_quote.quote_number, p_quote_id::text)
            || ' — Parcela ' || v_idx || '/' || v_parts
            || CASE WHEN v_term_name IS NOT NULL THEN ' (' || v_term_name || ')' ELSE '' END,
          'CRM_QUOTE:' || p_quote_id::text || ':' || v_idx,
          COALESCE(v_quote.order_number, v_quote.quote_number)
        );
      END;
    END LOOP;
  END IF;

  RETURN v_count;
END;
$$;