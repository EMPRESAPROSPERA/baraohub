CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_comercial, mod_crm
AS $$
DECLARE
  v_hub_company_id uuid;
  v_source text := NULL;
  v_item record;
  v_order_id uuid;
  v_template record;
  v_step_order int;
  v_count int := 0;
  v_items_total int := 0;
  v_existing int := 0;
  v_templates_total int := 0;
BEGIN
  -- 0) Anti-duplicidade
  SELECT count(*) INTO v_existing
  FROM mod_production.orders
  WHERE quote_id = p_quote_id;
  IF v_existing > 0 THEN
    RETURN 0;
  END IF;

  -- 1) Resolver hub_company_id: MOVEIS primeiro, fallback CRM
  SELECT hub_company_id INTO v_hub_company_id
  FROM mod_comercial.orcamentos_propostas
  WHERE id = p_quote_id LIMIT 1;
  IF FOUND THEN v_source := 'comercial_table'; END IF;

  IF v_source IS NULL THEN
    SELECT hub_company_id INTO v_hub_company_id
    FROM public.vw_mod_crm_proposals
    WHERE id = p_quote_id LIMIT 1;
    IF FOUND THEN v_source := 'crm_view'; END IF;
  END IF;

  IF v_source IS NULL THEN
    RAISE EXCEPTION 'Orçamento % não encontrado em nenhuma fonte', p_quote_id;
  END IF;

  -- 2) Validar itens
  IF v_source = 'comercial_table' THEN
    SELECT count(*) INTO v_items_total
    FROM mod_comercial.orcamentos_itens WHERE quote_id = p_quote_id;
  ELSE
    SELECT count(*) INTO v_items_total
    FROM public.vw_mod_crm_quote_items WHERE quote_id = p_quote_id;
  END IF;

  IF v_items_total = 0 THEN
    RAISE EXCEPTION 'Orçamento % não possui itens; OS não pode ser gerada', p_quote_id;
  END IF;

  -- 3) Templates disponíveis
  SELECT count(*) INTO v_templates_total
  FROM mod_production.step_templates
  WHERE hub_company_id = v_hub_company_id;

  -- 4) Iterar itens
  FOR v_item IN
    SELECT product_name, quantity FROM (
      SELECT product_name, quantity FROM mod_comercial.orcamentos_itens
        WHERE v_source = 'comercial_table' AND quote_id = p_quote_id
      UNION ALL
      SELECT product_name, quantity FROM public.vw_mod_crm_quote_items
        WHERE v_source = 'crm_view' AND quote_id = p_quote_id
    ) src
  LOOP
    INSERT INTO mod_production.orders (
      hub_company_id, quote_id, product_name, quantity, status
    ) VALUES (
      v_hub_company_id,
      p_quote_id,
      COALESCE(v_item.product_name, 'Item sem nome'),
      COALESCE(v_item.quantity, 1)::int,
      'pending'
    )
    RETURNING id INTO v_order_id;

    v_step_order := 0;
    IF v_templates_total > 0 THEN
      FOR v_template IN
        SELECT step_name FROM mod_production.step_templates
        WHERE hub_company_id = v_hub_company_id
        ORDER BY step_name
      LOOP
        v_step_order := v_step_order + 1;
        INSERT INTO mod_production.order_steps (
          production_order_id, step_name, step_order, is_completed, hub_company_id
        ) VALUES (v_order_id, v_template.step_name, v_step_order, false, v_hub_company_id);
      END LOOP;
    ELSE
      INSERT INTO mod_production.order_steps (
        production_order_id, step_name, step_order, is_completed, hub_company_id
      ) VALUES (v_order_id, 'Produção', 1, false, v_hub_company_id);
    END IF;

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;