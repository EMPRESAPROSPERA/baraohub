CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public','mod_production','mod_crm'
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
  v_order_steps    int;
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

    SELECT count(*) INTO v_order_steps
    FROM mod_production.order_steps WHERE production_order_id = v_order_id;

    IF v_order_items <> v_quote_items
       OR v_order_steps <> v_order_items * 8
    THEN
      RAISE EXCEPTION
        'OS % do orçamento % está INCOMPLETA (items=%, steps=%, esperado items=%, steps=%). Reparo manual proibido.',
        v_order_id, p_quote_id, v_order_items, v_order_steps,
        v_quote_items, v_quote_items * 8;
    END IF;

    -- Validação reforçada via view (regras pedidas)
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

  -- 8) Inserir itens + 8 etapas (sem preço, descrição padronizada)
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
      NULL,                         -- unit_price NULL na OS Móveis
      v_desc,
      'pending'
    ) RETURNING id INTO v_new_item_id;

    INSERT INTO mod_production.order_steps
      (production_order_id, order_item_id, hub_company_id, step_name, step_order, is_completed)
    VALUES
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Conferência do pedido', 1, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Corte',                2, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Montagem',             3, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Lixamento',            4, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Acabamento',           5, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Pintura/Verniz',       6, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Revisão',              7, false),
      (v_order_id, v_new_item_id, v_quote.hub_company_id, 'Qualidade',            8, false);
  END LOOP;

  -- 9) Validação final atômica (tabelas base)
  SELECT count(*) INTO v_order_items
  FROM mod_production.order_items WHERE production_order_id = v_order_id;

  SELECT count(*) INTO v_order_steps
  FROM mod_production.order_steps WHERE production_order_id = v_order_id;

  IF v_order_items <> v_quote_items THEN
    RAISE EXCEPTION 'Falha de integridade: itens criados=% diferente do orçamento=%',
      v_order_items, v_quote_items;
  END IF;

  IF v_order_steps <> v_order_items * 8 THEN
    RAISE EXCEPTION 'Falha de integridade: etapas=% (esperado=%)',
      v_order_steps, v_order_items * 8;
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

-- Atualizar função do trigger para suportar multi-status (approved/won) e atomicidade ruidosa para Móveis
CREATE OR REPLACE FUNCTION public.trg_auto_generate_production_orders()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public','mod_crm','mod_production'
AS $function$
DECLARE
  v_moveis_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_order_id  uuid;
  v_err_msg   text;
BEGIN
  -- Disparar apenas na transição para approved ou won
  IF NEW.status NOT IN ('won','approved')
     OR OLD.status IN ('won','approved')
     OR NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.hub_company_id = v_moveis_id THEN
    -- Barão dos Móveis: ATÔMICO. RAISE EXCEPTION interrompe a transação do orçamento.
    BEGIN
      v_order_id := public.generate_production_order_v2_from_quote(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      v_err_msg := SQLERRM;
      -- Registrar log de erro (em transação autônoma via dblink se necessário, mas aqui audit_logs pode falhar se o raise subir)
      -- Tentamos registrar audit_log antes de subir o erro principal
      BEGIN
        INSERT INTO public.audit_logs(user_id, hub_company_id, module, table_name, action, record_id, new_values)
        VALUES (auth.uid(), NEW.hub_company_id, 'producao', 'mod_crm_quotes',
                'auto_os_failed_moveis', NEW.id::text,
                jsonb_build_object('error', v_err_msg, 'quote_id', NEW.id));
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
      RAISE EXCEPTION 'Não foi possível aprovar o orçamento. Falha ao gerar Ordem de Serviço: %', v_err_msg;
    END;
  ELSE
    -- Barão das Madeiras / Outras: Comportamento legado preservado (best-effort silencioso)
    BEGIN
      PERFORM public.generate_production_orders_from_quote(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      BEGIN
        INSERT INTO public.audit_logs(user_id, hub_company_id, module, table_name, action, record_id, new_values)
        VALUES (auth.uid(), NEW.hub_company_id, 'producao', 'mod_crm_quotes',
                'auto_os_failed_legacy', NEW.id::text,
                jsonb_build_object('error', SQLERRM, 'quote_id', NEW.id));
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
      -- Não sobe erro (mantém compatibilidade com Madeiras)
    END;
  END IF;

  RETURN NEW;
END;
$function$;

-- Recriar trigger restrito a UPDATE OF status (sem INSERT)
DROP TRIGGER IF EXISTS trg_auto_generate_production_orders ON mod_crm.mod_crm_quotes;
CREATE TRIGGER trg_auto_generate_production_orders
AFTER UPDATE OF status ON mod_crm.mod_crm_quotes
FOR EACH ROW
EXECUTE FUNCTION public.trg_auto_generate_production_orders();
