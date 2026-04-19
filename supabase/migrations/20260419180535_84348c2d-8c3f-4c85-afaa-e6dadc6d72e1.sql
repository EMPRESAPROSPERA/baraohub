-- Trigger de roteamento INSTEAD OF INSERT
CREATE OR REPLACE FUNCTION public.vw_mod_crm_quote_items_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_comercial, mod_crm
AS $$
DECLARE
  v_in_comercial boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM mod_comercial.orcamentos_propostas WHERE id = NEW.quote_id)
    INTO v_in_comercial;

  IF v_in_comercial THEN
    INSERT INTO mod_comercial.orcamentos_itens
      (id, quote_id, product_id, product_name, product_code, quantity, unit_price,
       total_price, description, calc_snapshot, dof_lote_id, unit, created_at)
    VALUES
      (COALESCE(NEW.id, gen_random_uuid()), NEW.quote_id, NEW.product_id, NEW.product_name,
       NEW.product_code, COALESCE(NEW.quantity,1), COALESCE(NEW.unit_price,0),
       COALESCE(NEW.total_price,0), NEW.description, NEW.calc_snapshot, NEW.dof_lote_id,
       NEW.unit, COALESCE(NEW.created_at, now()));
  ELSE
    INSERT INTO mod_crm.mod_crm_quote_items
      (id, quote_id, product_id, product_name, product_sku, quantity, unit_price,
       total_price, description, calc_snapshot, dof_lote_id, unit, created_at)
    VALUES
      (COALESCE(NEW.id, gen_random_uuid()), NEW.quote_id, NEW.product_id, NEW.product_name,
       NEW.product_code, COALESCE(NEW.quantity,1), COALESCE(NEW.unit_price,0),
       COALESCE(NEW.total_price,0), NEW.description, NEW.calc_snapshot, NEW.dof_lote_id,
       NEW.unit, COALESCE(NEW.created_at, now()));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vw_mod_crm_quote_items_insert_trg ON public.vw_mod_crm_quote_items;
CREATE TRIGGER vw_mod_crm_quote_items_insert_trg
INSTEAD OF INSERT ON public.vw_mod_crm_quote_items
FOR EACH ROW EXECUTE FUNCTION public.vw_mod_crm_quote_items_insert();

-- Re-executar E2E P2 usando o path real do botão (view + RPC)
DO $$
DECLARE
  v_company uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
  v_customer uuid := '08d3b5b9-9629-45d8-a07a-f10d36ef1ee0';
  v_quote_id uuid;
  v_item_id uuid;
  v_os_count int;
  v_order_id uuid;
  v_delivery_id uuid;
BEGIN
  -- 1) Orçamento (mesma tabela que SalesRepository usa via vw_mod_crm_proposals)
  INSERT INTO mod_comercial.orcamentos_propostas
    (customer_id, hub_company_id, quote_type, status, total, gross_amount, net_amount, sale_date, valid_until, notes)
  VALUES
    (v_customer, v_company, 'furniture', 'draft', 1500.00, 1500.00, 1500.00, CURRENT_DATE, CURRENT_DATE + 30, 'E2E P2 final UI nova MOVEIS')
  RETURNING id INTO v_quote_id;

  -- 2) Item via VIEW (mesmo path da UI nova)
  INSERT INTO public.vw_mod_crm_quote_items
    (quote_id, product_name, product_code, quantity, unit_price, total_price, description)
  VALUES
    (v_quote_id, 'Mesa de Jantar 6 lugares (E2E P2)', 'MESA-001', 1, 1500.00, 1500.00, 'Item E2E P2');

  SELECT id INTO v_item_id FROM mod_comercial.orcamentos_itens WHERE quote_id=v_quote_id LIMIT 1;

  -- 3) Aprovar + RPC
  UPDATE mod_comercial.orcamentos_propostas
     SET status='won',
         order_number='PED-2026-' || upper(substr(v_quote_id::text,1,4)),
         converted_at=now()
   WHERE id=v_quote_id;

  SELECT public.generate_production_orders_from_quote(v_quote_id) INTO v_os_count;

  SELECT id INTO v_order_id
    FROM mod_production.orders
   WHERE quote_id=v_quote_id
   ORDER BY created_at DESC
   LIMIT 1;

  -- 4) Finalizar OS
  UPDATE mod_production.orders
     SET status='finalizado',
         production_finished_at=now(),
         finish_date=CURRENT_DATE
   WHERE id=v_order_id;

  -- 5) Delivery
  SELECT id INTO v_delivery_id
    FROM mod_logistics.deliveries
   WHERE notes ILIKE '%' || v_order_id::text || '%'
      OR (order_id IS NOT NULL AND order_id::text=v_order_id::text)
   ORDER BY created_at DESC
   LIMIT 1;

  INSERT INTO public.audit_logs(action, module, table_name, record_id, hub_company_id, new_values)
  VALUES ('e2e_p2_final', 'comercial', 'orcamentos_propostas', v_quote_id::text, v_company,
    jsonb_build_object(
      'quote_id', v_quote_id,
      'item_id', v_item_id,
      'os_count', v_os_count,
      'order_id', v_order_id,
      'delivery_id', v_delivery_id
    ));
END $$;