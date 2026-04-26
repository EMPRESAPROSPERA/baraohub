CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_production', 'mod_comercial', 'mod_crm'
AS $function$
DECLARE
  v_company uuid;
  v_customer uuid;
  v_count int := 0;
  v_existing int := 0;
  v_item record;
  v_source text;
  v_quote_id_for_fk uuid;
  v_crm_marker text;
  v_notes_prefix text := '';
BEGIN
  -- 1) Identifica origem do orçamento
  SELECT 'comercial', hub_company_id, customer_id
    INTO v_source, v_company, v_customer
    FROM mod_comercial.orcamentos_propostas
   WHERE id = p_quote_id;

  IF v_source IS NULL THEN
    SELECT 'crm', hub_company_id, customer_id
      INTO v_source, v_company, v_customer
      FROM mod_crm.mod_crm_quotes
     WHERE id = p_quote_id;
  END IF;

  IF v_source IS NULL THEN
    RAISE EXCEPTION 'Orçamento % não encontrado em nenhuma origem', p_quote_id;
  END IF;

  -- 2) Idempotência por origem
  IF v_source = 'comercial' THEN
    SELECT count(*) INTO v_existing
      FROM mod_production.orders
     WHERE quote_id = p_quote_id;
  ELSE
    -- Origem CRM: rastreio via marca em issue_notes
    v_crm_marker := '[CRM_QUOTE:' || p_quote_id::text || ']';
    SELECT count(*) INTO v_existing
      FROM mod_production.orders
     WHERE hub_company_id = v_company
       AND issue_notes LIKE v_crm_marker || '%';
  END IF;

  IF v_existing > 0 THEN
    RETURN 0;
  END IF;

  -- 3) Define se o quote_id pode ser gravado (FK aponta para mod_comercial)
  v_quote_id_for_fk := CASE WHEN v_source = 'comercial' THEN p_quote_id ELSE NULL END;
  IF v_source = 'crm' THEN
    v_notes_prefix := '[CRM_QUOTE:' || p_quote_id::text || '] ';
  END IF;

  -- 4) Insere as OS para cada item do orçamento
  FOR v_item IN
    SELECT product_name, quantity, description
      FROM mod_comercial.orcamentos_itens
     WHERE quote_id = p_quote_id
    UNION ALL
    SELECT product_name, quantity, description
      FROM mod_crm.mod_crm_quote_items
     WHERE quote_id = p_quote_id
  LOOP
    INSERT INTO mod_production.orders
      (quote_id, customer_id, hub_company_id, product_name,
       quantity, status, quality_notes, issue_notes, created_at)
    VALUES
      (v_quote_id_for_fk, v_customer, v_company, v_item.product_name,
       COALESCE(v_item.quantity, 1)::int, 'pending', v_item.description,
       NULLIF(v_notes_prefix, ''), now());

    v_count := v_count + 1;
  END LOOP;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'Este orçamento não possui itens.';
  END IF;

  RETURN v_count;
END;
$function$;