CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'mod_production', 'mod_crm', 'core'
AS $function$
DECLARE
  v_quote          RECORD;
  v_item           RECORD;
  v_view           RECORD;
  v_order_id       uuid;
  v_order_status   text;
  v_actor_id       uuid := auth.uid();
  v_expected_date  date;
  v_new_item_id    uuid;
  v_company_id     uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_quote_items    int;
  v_order_items    int;
  v_desc           text;
  v_calc           jsonb;
  v_can_resync     boolean;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Sessão inválida para converter orçamento de Móveis';
  END IF;

  SELECT *
    INTO v_quote
    FROM mod_crm.mod_crm_quotes
   WHERE id = p_quote_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orçamento % não encontrado', p_quote_id;
  END IF;

  IF v_quote.hub_company_id <> v_company_id THEN
    RAISE EXCEPTION 'RPC exclusiva da Barão dos Móveis (quote=%, hub=%)',
      p_quote_id, v_quote.hub_company_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM core.profiles profile
     WHERE profile.user_id = v_actor_id
       AND profile.is_active IS TRUE
       AND (
         profile.role::text = 'superadmin'
         OR EXISTS (
           SELECT 1
             FROM core.core_user_companies membership
            WHERE membership.user_id = v_actor_id
              AND membership.company_id = v_company_id
         )
       )
  ) THEN
    RAISE EXCEPTION 'Usuário ativo sem acesso à Barão dos Móveis não pode converter orçamento';
  END IF;

  IF v_quote.customer_id IS NULL THEN
    RAISE EXCEPTION 'Erro: Orçamento % sem cliente identificado. Identifique o cliente antes de aprovar.', p_quote_id;
  END IF;

  SELECT count(*)
    INTO v_quote_items
    FROM mod_crm.mod_crm_quote_items
   WHERE quote_id = p_quote_id;
  IF v_quote_items = 0 THEN
    RAISE EXCEPTION 'Erro: Orçamento % sem itens. Adicione itens antes de aprovar.', p_quote_id;
  END IF;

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

  SELECT id, status
    INTO v_order_id, v_order_status
    FROM mod_production.orders
   WHERE crm_quote_id = p_quote_id
   LIMIT 1;

  IF v_order_id IS NOT NULL THEN
    SELECT count(*)
      INTO v_order_items
      FROM mod_production.order_items
     WHERE production_order_id = v_order_id;

    IF v_order_items <> v_quote_items THEN
      -- O orçamento foi editado depois de gerar a OS.
      -- Ressincroniza apenas se a OS ainda não iniciou de fato.
      v_can_resync := (
        COALESCE(v_order_status, 'aguardando') = 'aguardando'
        AND NOT EXISTS (
          SELECT 1 FROM mod_production.order_steps s
           WHERE s.production_order_id = v_order_id
             AND s.is_completed IS TRUE
        )
        AND NOT EXISTS (
          SELECT 1 FROM mod_production.quality_control q
           WHERE q.production_order_id = v_order_id
        )
        AND NOT EXISTS (
          SELECT 1 FROM mod_logistics.deliveries d
           WHERE d.production_order_id = v_order_id
        )
      );

      IF NOT v_can_resync THEN
        RAISE EXCEPTION
          'O orçamento foi alterado após a geração da OS % (itens na OS=%, itens no orçamento=%), que já está em andamento. Reverta a alteração do orçamento ou cancele a OS antes de reaprovar.',
          v_order_id, v_order_items, v_quote_items;
      END IF;

      -- order_steps possui FK ON DELETE CASCADE para order_items
      DELETE FROM mod_production.order_items
       WHERE production_order_id = v_order_id;

      FOR v_item IN
        SELECT product_name, product_sku, product_id, quantity, calc_snapshot, description
          FROM mod_crm.mod_crm_quote_items
         WHERE quote_id = p_quote_id
      LOOP
        v_calc := COALESCE(v_item.calc_snapshot, '{}'::jsonb);
        v_desc := v_item.product_name
               || ' | Medida: ' || COALESCE(v_calc->>'measurement', 'Não especificada')
               || ' | Acabamento: ' || COALESCE(v_calc->>'finish', v_calc->>'acabamento', 'Não especificado');

        INSERT INTO mod_production.order_items (
          production_order_id, hub_company_id, product_name, product_sku,
          quantity, unit_price, description, status
        ) VALUES (
          v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku,
          COALESCE(v_item.quantity, 1), NULL, v_desc, 'pending'
        ) RETURNING id INTO v_new_item_id;
      END LOOP;

      SELECT count(*)
        INTO v_order_items
        FROM mod_production.order_items
       WHERE production_order_id = v_order_id;

      IF v_order_items <> v_quote_items THEN
        RAISE EXCEPTION
          'Falha ao ressincronizar OS %: itens criados=% diferente do orçamento=%',
          v_order_id, v_order_items, v_quote_items;
      END IF;
    END IF;

    SELECT customer_name, item_principal, item_count
      INTO v_view
      FROM public.vw_mod_production_orders_moveis
     WHERE id = v_order_id;

    IF v_view.customer_name IS NULL
       OR v_view.customer_name = ''
       OR v_view.customer_name = 'Cliente não identificado'
       OR v_view.item_principal IS NULL
       OR COALESCE(v_view.item_count, 0) < 1 THEN
      RAISE EXCEPTION
        'OS % falhou validação de view (customer_name=%, item_principal=%, item_count=%)',
        v_order_id, v_view.customer_name, v_view.item_principal, v_view.item_count;
    END IF;

    UPDATE mod_production.orders
       SET customer_id = v_quote.customer_id,
           mod_customer_id = v_quote.customer_id,
           expected_finish_date = COALESCE(expected_finish_date, v_expected_date),
           payment_terms = COALESCE(v_quote.payment_terms, payment_terms),
           updated_at = now()
     WHERE id = v_order_id;

    RETURN v_order_id;
  END IF;

  INSERT INTO mod_production.orders (
    hub_company_id, product_name, quantity, status, crm_quote_id,
    customer_id, mod_customer_id, expected_finish_date, payment_terms,
    salesperson_end_user_id, created_at, updated_at
  ) VALUES (
    v_quote.hub_company_id,
    COALESCE(v_quote.quote_number, 'Pedido ' || substring(p_quote_id::text from 1 for 8)),
    1, 'aguardando', p_quote_id,
    v_quote.customer_id, v_quote.customer_id, v_expected_date, v_quote.payment_terms,
    v_actor_id, now(), now()
  ) RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT product_name, product_sku, product_id, quantity, calc_snapshot, description
      FROM mod_crm.mod_crm_quote_items
     WHERE quote_id = p_quote_id
  LOOP
    v_calc := COALESCE(v_item.calc_snapshot, '{}'::jsonb);
    v_desc := v_item.product_name
           || ' | Medida: ' || COALESCE(v_calc->>'measurement', 'Não especificada')
           || ' | Acabamento: ' || COALESCE(v_calc->>'finish', v_calc->>'acabamento', 'Não especificado');

    INSERT INTO mod_production.order_items (
      production_order_id, hub_company_id, product_name, product_sku,
      quantity, unit_price, description, status
    ) VALUES (
      v_order_id, v_quote.hub_company_id, v_item.product_name, v_item.product_sku,
      COALESCE(v_item.quantity, 1), NULL, v_desc, 'pending'
    ) RETURNING id INTO v_new_item_id;
  END LOOP;

  SELECT count(*)
    INTO v_order_items
    FROM mod_production.order_items
   WHERE production_order_id = v_order_id;
  IF v_order_items <> v_quote_items THEN
    RAISE EXCEPTION 'Falha de integridade: itens criados=% diferente do orçamento=%',
      v_order_items, v_quote_items;
  END IF;

  SELECT customer_name, item_principal, item_count
    INTO v_view
    FROM public.vw_mod_production_orders_moveis
   WHERE id = v_order_id;
  IF v_view.customer_name IS NULL
     OR v_view.customer_name = ''
     OR v_view.customer_name = 'Cliente não identificado'
     OR v_view.item_principal IS NULL
     OR COALESCE(v_view.item_count, 0) < 1 THEN
    RAISE EXCEPTION
      'Falha de integridade na view para OS % (customer_name=%, item_principal=%, item_count=%)',
      v_order_id, v_view.customer_name, v_view.item_principal, v_view.item_count;
  END IF;

  RETURN v_order_id;
END;
$function$;