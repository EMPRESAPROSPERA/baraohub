-- P0.1: Corrigir generate_production_orders_from_quote para suportar mod_comercial
CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_production', 'mod_crm', 'mod_comercial'
AS $function$
DECLARE
  v_hub_company_id uuid;
  v_source text;
  v_item RECORD;
  v_template RECORD;
  v_order_id uuid;
  v_count integer := 0;
  v_step_seq integer;
  v_has_templates boolean;
BEGIN
  -- 1) Tentar leitura via view CRM (caminho legado)
  SELECT hub_company_id INTO v_hub_company_id
  FROM public.vw_mod_crm_proposals
  WHERE id = p_quote_id
  LIMIT 1;

  IF v_hub_company_id IS NOT NULL THEN
    v_source := 'crm';
  ELSE
    -- 2) Fallback: ler diretamente em mod_comercial.orcamentos_propostas (MOVEIS)
    SELECT hub_company_id INTO v_hub_company_id
    FROM mod_comercial.orcamentos_propostas
    WHERE id = p_quote_id
    LIMIT 1;

    IF v_hub_company_id IS NOT NULL THEN
      v_source := 'comercial';
    END IF;
  END IF;

  IF v_hub_company_id IS NULL THEN
    RAISE EXCEPTION 'Orçamento % não encontrado em nenhuma fonte', p_quote_id;
  END IF;

  -- Proteção contra duplicidade
  IF EXISTS (SELECT 1 FROM mod_production.orders WHERE quote_id = p_quote_id) THEN
    RAISE NOTICE 'OS já existe para orçamento %', p_quote_id;
    RETURN 0;
  END IF;

  -- 3) Iterar pelos itens conforme a fonte
  FOR v_item IN
    SELECT
      i.id,
      COALESCE(i.product_name, i.description, 'Item') AS product_name,
      COALESCE(i.quantity, 1) AS quantity
    FROM (
      SELECT id, product_name, description, quantity
      FROM public.vw_mod_crm_quote_items
      WHERE quote_id = p_quote_id AND v_source = 'crm'
      UNION ALL
      SELECT id, product_name, description, quantity
      FROM mod_comercial.orcamentos_itens
      WHERE quote_id = p_quote_id AND v_source = 'comercial'
    ) i
  LOOP
    INSERT INTO mod_production.orders (
      hub_company_id, quote_id, quote_item_id, product_name,
      quantity, status, created_at
    ) VALUES (
      v_hub_company_id, p_quote_id, v_item.id,
      v_item.product_name, v_item.quantity, 'pending', now()
    ) RETURNING id INTO v_order_id;

    v_count := v_count + 1;

    SELECT EXISTS (
      SELECT 1 FROM mod_production.step_templates
      WHERE hub_company_id = v_hub_company_id AND is_active = true
    ) INTO v_has_templates;

    IF v_has_templates THEN
      v_step_seq := 0;
      FOR v_template IN
        SELECT * FROM mod_production.step_templates
        WHERE hub_company_id = v_hub_company_id AND is_active = true
        ORDER BY sequence NULLS LAST, name
      LOOP
        v_step_seq := v_step_seq + 1;
        INSERT INTO mod_production.order_steps (
          order_id, name, sequence, status, work_center_id, created_at
        ) VALUES (
          v_order_id, v_template.name, v_step_seq, 'pending',
          v_template.work_center_id, now()
        );
      END LOOP;
    ELSE
      INSERT INTO mod_production.order_steps (
        order_id, name, sequence, status, created_at
      ) VALUES (v_order_id, 'Produção', 1, 'pending', now());
    END IF;
  END LOOP;

  RETURN v_count;
END;
$function$;