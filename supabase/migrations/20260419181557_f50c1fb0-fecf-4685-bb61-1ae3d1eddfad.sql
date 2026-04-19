-- 1) Reverter FK de mod_crm.mod_crm_quote_items.quote_id para mod_crm.mod_crm_quotes
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'mod_crm.mod_crm_quote_items'::regclass
       AND contype = 'f'
       AND conname ILIKE '%quote_id%'
  LOOP
    EXECUTE format('ALTER TABLE mod_crm.mod_crm_quote_items DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE mod_crm.mod_crm_quote_items
  ADD CONSTRAINT mod_crm_quote_items_quote_id_fkey
  FOREIGN KEY (quote_id) REFERENCES mod_crm.mod_crm_quotes(id) ON DELETE CASCADE;

-- 2) Ajustar RPC generate_production_orders_from_quote para ler de ambas origens
CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_comercial, mod_crm
AS $$
DECLARE
  v_company uuid;
  v_customer uuid;
  v_count int := 0;
  v_item record;
  v_order_id uuid;
  v_source text;
BEGIN
  -- Identifica origem do orçamento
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

  -- Itera itens de ambas as origens (UNION ALL)
  FOR v_item IN
    SELECT id, product_id, product_name, quantity, unit_price, total_price, description
      FROM mod_comercial.orcamentos_itens
     WHERE quote_id = p_quote_id
    UNION ALL
    SELECT id, product_id, product_name, quantity, unit_price, total_price, description
      FROM mod_crm.mod_crm_quote_items
     WHERE quote_id = p_quote_id
  LOOP
    INSERT INTO mod_production.orders
      (quote_id, quote_item_id, customer_id, hub_company_id, product_id, product_name,
       quantity, unit_price, total_price, status, created_at)
    VALUES
      (p_quote_id, v_item.id, v_customer, v_company, v_item.product_id, v_item.product_name,
       COALESCE(v_item.quantity,1), COALESCE(v_item.unit_price,0), COALESCE(v_item.total_price,0),
       'pendente', now())
    RETURNING id INTO v_order_id;

    v_count := v_count + 1;
  END LOOP;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'Este orçamento não possui itens.';
  END IF;

  RETURN v_count;
END;
$$;