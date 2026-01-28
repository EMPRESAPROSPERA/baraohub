-- Criar trigger INSTEAD OF INSERT para a view vw_mod_production_orders
CREATE OR REPLACE FUNCTION public.vw_mod_production_orders_insert()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO mod_production.orders (
    id,
    company_id,
    order_id,
    product_name,
    quantity,
    status,
    start_date,
    expected_finish_date,
    finish_date,
    quality_notes,
    quote_id,
    issue_notes,
    assigned_operator,
    execution_process,
    customer_id,
    payment_terms,
    hub_company_id,
    hub_unit_id,
    mod_quote_id,
    mod_customer_id,
    dof_lote_id,
    dof_number,
    dof_color_tag,
    created_at,
    updated_at
  ) VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.company_id,
    NEW.order_id,
    NEW.product_name,
    NEW.quantity,
    COALESCE(NEW.status, 'aguardando'),
    NEW.start_date,
    NEW.expected_finish_date,
    NEW.finish_date,
    NEW.quality_notes,
    NEW.quote_id,
    NEW.issue_notes,
    NEW.assigned_operator,
    NEW.execution_process,
    NEW.customer_id,
    NEW.payment_terms,
    NEW.hub_company_id,
    NEW.hub_unit_id,
    NEW.mod_quote_id,
    NEW.mod_customer_id,
    NEW.dof_lote_id,
    NEW.dof_number,
    NEW.dof_color_tag,
    COALESCE(NEW.created_at, NOW()),
    COALESCE(NEW.updated_at, NOW())
  )
  RETURNING * INTO NEW;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar o trigger na view
DROP TRIGGER IF EXISTS vw_mod_production_orders_insert_trigger ON public.vw_mod_production_orders;
CREATE TRIGGER vw_mod_production_orders_insert_trigger
  INSTEAD OF INSERT ON public.vw_mod_production_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.vw_mod_production_orders_insert();