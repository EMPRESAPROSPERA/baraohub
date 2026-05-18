CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_production', 'mod_crm'
AS $function$
DECLARE
  v_quote          RECORD;
  v_item           RECORD;
  v_view           RECORD;
  v_order_id       uuid;
  v_expected_date  date;
  v_new_item_id    uuid;
  v_company_id     uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_quote_items    int;
  v_order_items    int;
  v_desc           text;
  v_calc           jsonb;
BEGIN
  -- 1) Carregar orçamento
  SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orçamento % não encontrado', p_quote_id;
  END IF;

  -- 2) Tenant guard
  IF v_quote.hub_company_id <> v_company_id THEN
    RAISE EXCEPTION 'RPC exclusiva da Barão dos Móveis (quote=%, hub=%)',
      p_quote_id, v_quote.hub_company_id;
  END IF;

  -- 3) Cliente obrigatório
  IF v_quote.customer_id IS NULL THEN
    RAISE EXCEPTION 'Erro: Orçamento % sem cliente identificado. Identifique o cliente antes de aprovar.', p_quote_id;
  END IF;

  -- 4) Itens existem
  SELECT count(*) INTO v_quote_items
  FROM mod_crm.mod_crm_quote_items
  WHERE quote_id = p_quote_id;
  IF v_quote_items = 0 THEN
    RAISE EXCEPTION 'Erro: Orçamento % sem itens. Adicione itens antes de aprovar.', p_quote_id;
  END IF;

  -- 5) Nenhum item sem product_name (bloqueio solicitado)
  IF EXISTS (
    SELECT 1
    FROM mod_crm.mod_crm_quote_items
    WHERE quote_id = p_quote_id
      AND (product_name IS NULL OR btrim(product_name) = '')
  ) THEN
    RAISE EXCEPTION 'Erro: orçamento possui item sem nome de produto. Corrija antes de aprovar.';
  END IF;

  v_expected_date := COALESCE(
    v_quote.delivery_forecast,
    (v_quote.created_at::date + INTERVAL '15 days')::date
  );

  -- 6) Idempotência: validar OS existente
  SELECT id INTO v_order_id
  FROM mod_production.orders
  WHERE crm_quote_id = p_quote_id
  LIMIT 1;

  IF v_order_id IS NOT NULL THEN
    -- Validar integridade da OS existente nas tabelas base
    SELECT count(*) INTO v_order_items
    FROM mod_production.order_items WHERE production_order_id = v_order_id;

    -- Removida validação de steps = items * 8 (P0 G3 - Sprint 2)
    IF v_order_items <> v_quote_items THEN
      RAISE EXCEPTION
        'OS % do orçamento % está INCOMPLETA (items=%, esperado items=%). Reparo manual proibido.',
        v_order_id, p_quote_id, v_order_items, v_quote_items;
    END IF;

    -- Validação reforçada via view
    SELECT customer_name, item_principal, item_count
      INTO v_view
      FROM public.vw_mod_production_orders_moveis
      WHERE id = v_order_id;

    IF v_view.customer_name IS NULL
       OR v_view.customer_name = ''
       OR v_view.customer_name = 'Cliente não identificado'
       OR v_view.item_principal IS NULL
       OR COALESCE(v_view.item_count, 0) < 1
    THEN
      RAISE EXCEPTION
        'OS % falhou validação de view (customer_name=%, item_principal=%, item_count=%)',
        v_order_id, v_view.customer_name, v_view.item_principal, v_view.item_count;
    END IF;

    -- OS íntegra: apenas atualiza metadados
    UPDATE mod_production.orders
    SET customer_id          = v_quote.customer_id,
        mod_customer_id      = v_quote.customer_id,
        expected_finish_date = COALESCE(expected_finish_date, v_expected_date),
        payment_terms        = COALESCE(v_quote.payment_terms, payment_terms),
        updated_at           = now()
    WHERE id = v_order_id;

    RETURN v_order_id;
  END IF;

  -- 7) Criar nova OS
  INSERT INTO mod_production.orders (
    hub_company_id, product_name, quantity, status, crm_quote_id,
    customer_id, mod_customer_id, expected_finish_date, payment_terms,
    created_at, updated_at
  ) VALUES (
    v_quote.hub_company_id,
    COALESCE(v_quote.quote_number, 'Pedido ' || substring(p_quote_id::text from 1 for 8)),
    1, 'aguardando', p_quote_id,
    v_quote.customer_id, v_quote.customer_id, v_expected_date, v_quote.payment_terms,
    now(), now()
  ) RETURNING id INTO v_order_id;

  -- 8) Inserir itens (P0 G3 - Etapas agora são manuais)
  FOR v_item IN
    SELECT product_name, product_sku, product_id, quantity, calc_snapshot, description
    FROM mod_crm.mod_crm_quote_items
    WHERE quote_id = p_quote_id
  LOOP
    v_calc := COALESCE(v_item.calc_snapshot, '{}'::jsonb);
    v_desc := v_item.product_name
           || ' | Medida: '    || COALESCE(v_calc->>'measurement', 'Não especificada')
           || ' | Acabamento: '|| COALESCE(v_calc->>'finish', v_calc->>'acabamento', 'Não especificado');

    INSERT INTO mod_production.order_items (
      production_order_id, hub_company_id, product_name, product_sku,
      quantity, unit_price, description, status
    ) VALUES (
      v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku,
      COALESCE(v_item.quantity, 1),
      NULL,
      v_desc,
      'pending'
    ) RETURNING id INTO v_new_item_id;

    -- BLOCO REMOVIDO: Inserção de 8 etapas pré-definidas.
  END LOOP;

  -- 9) Validação final atômica (tabelas base)
  SELECT count(*) INTO v_order_items
  FROM mod_production.order_items WHERE production_order_id = v_order_id;

  IF v_order_items <> v_quote_items THEN
    RAISE EXCEPTION 'Falha de integridade: itens criados=% diferente do orçamento=%',
      v_order_items, v_quote_items;
  END IF;

  -- 10) Validação final reforçada via view (pós-insert)
  SELECT customer_name, item_principal, item_count
    INTO v_view
    FROM public.vw_mod_production_orders_moveis
    WHERE id = v_order_id;

  IF v_view.customer_name IS NULL
     OR v_view.customer_name = ''
     OR v_view.customer_name = 'Cliente não identificado'
     OR v_view.item_principal IS NULL
     OR COALESCE(v_view.item_count, 0) < 1
  THEN
    RAISE EXCEPTION
      'Falha de integridade na view para OS % (customer_name=%, item_principal=%, item_count=%)',
      v_order_id, v_view.customer_name, v_view.item_principal, v_view.item_count;
  END IF;

  RETURN v_order_id;
END;
$function$;