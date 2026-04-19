CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_comercial, mod_crm
AS $$
DECLARE
  v_hub_company_id uuid;
  v_quote_number text;
  v_source text := NULL;
  v_item record;
  v_order_id uuid;
  v_template record;
  v_step_order int;
  v_count int := 0;
BEGIN
  -- 1) Tentar localizar o orçamento na view do CRM
  BEGIN
    SELECT hub_company_id, quote_number
      INTO v_hub_company_id, v_quote_number
    FROM public.vw_mod_crm_proposals
    WHERE id = p_quote_id
    LIMIT 1;
    IF FOUND THEN
      v_source := 'crm_view';
    END IF;
  EXCEPTION WHEN others THEN
    v_source := NULL;
  END;

  -- 2) Fallback para mod_comercial.orcamentos_propostas (MOVEIS)
  IF v_source IS NULL THEN
    BEGIN
      SELECT hub_company_id, COALESCE(quote_number, id::text)
        INTO v_hub_company_id, v_quote_number
      FROM mod_comercial.orcamentos_propostas
      WHERE id = p_quote_id
      LIMIT 1;
      IF FOUND THEN
        v_source := 'comercial_table';
      END IF;
    EXCEPTION WHEN others THEN
      v_source := NULL;
    END;
  END IF;

  IF v_source IS NULL THEN
    RAISE EXCEPTION 'Orçamento % não encontrado em nenhuma fonte', p_quote_id;
  END IF;

  -- 3) Iterar itens conforme a fonte
  IF v_source = 'crm_view' THEN
    FOR v_item IN
      SELECT id, product_name, quantity
      FROM public.vw_mod_crm_quote_items
      WHERE quote_id = p_quote_id
    LOOP
      -- Inserir OS (apenas colunas reais)
      INSERT INTO mod_production.orders (
        hub_company_id,
        quote_id,
        product_name,
        quantity,
        status
      ) VALUES (
        v_hub_company_id,
        p_quote_id,
        COALESCE(v_item.product_name, 'Item sem nome'),
        COALESCE(v_item.quantity, 1),
        'pending'
      )
      RETURNING id INTO v_order_id;

      -- Gerar etapas a partir dos templates
      v_step_order := 0;
      FOR v_template IN
        SELECT step_name, step_description
        FROM mod_production.step_templates
        WHERE hub_company_id = v_hub_company_id
        ORDER BY step_name
      LOOP
        v_step_order := v_step_order + 1;
        INSERT INTO mod_production.order_steps (
          production_order_id,
          step_name,
          step_order,
          is_completed
        ) VALUES (
          v_order_id,
          v_template.step_name,
          v_step_order,
          false
        );
      END LOOP;

      v_count := v_count + 1;
    END LOOP;
  ELSE
    -- comercial_table (MOVEIS)
    FOR v_item IN
      SELECT id, product_name, quantity
      FROM mod_comercial.orcamentos_itens
      WHERE quote_id = p_quote_id
    LOOP
      INSERT INTO mod_production.orders (
        hub_company_id,
        quote_id,
        product_name,
        quantity,
        status
      ) VALUES (
        v_hub_company_id,
        p_quote_id,
        COALESCE(v_item.product_name, 'Item sem nome'),
        COALESCE(v_item.quantity, 1),
        'pending'
      )
      RETURNING id INTO v_order_id;

      v_step_order := 0;
      FOR v_template IN
        SELECT step_name, step_description
        FROM mod_production.step_templates
        WHERE hub_company_id = v_hub_company_id
        ORDER BY step_name
      LOOP
        v_step_order := v_step_order + 1;
        INSERT INTO mod_production.order_steps (
          production_order_id,
          step_name,
          step_order,
          is_completed
        ) VALUES (
          v_order_id,
          v_template.step_name,
          v_step_order,
          false
        );
      END LOOP;

      v_count := v_count + 1;
    END LOOP;
  END IF;

  RETURN v_count;
END;
$$;