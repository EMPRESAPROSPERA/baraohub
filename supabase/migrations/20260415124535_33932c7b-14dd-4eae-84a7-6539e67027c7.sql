-- 1. Add order_number and converted_at to mod_crm.mod_crm_quotes
ALTER TABLE mod_crm.mod_crm_quotes
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS converted_at TIMESTAMPTZ;

-- 2. Also add to mod_comercial.orcamentos_propostas for the legacy path
ALTER TABLE mod_comercial.orcamentos_propostas
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS converted_at TIMESTAMPTZ;

-- 3. Recreate vw_mod_comercial_proposals to include new columns
CREATE OR REPLACE VIEW public.vw_mod_comercial_proposals AS
SELECT
  id,
  hub_company_id,
  customer_id,
  lead_id,
  deal_id,
  quote_number,
  status,
  amount_total,
  amount_discount,
  amount_net,
  valid_until,
  salesperson_end_user_id,
  created_at,
  updated_at,
  notes,
  payment_terms,
  quote_type,
  delivery_forecast,
  payment_method_id,
  order_number,
  converted_at
FROM mod_crm.mod_crm_quotes;

-- 4. Recreate vw_mod_crm_proposals to include new columns
CREATE OR REPLACE VIEW public.vw_mod_crm_proposals AS
SELECT
  id,
  hub_company_id,
  customer_id,
  lead_id,
  deal_id,
  quote_number,
  status,
  amount_total,
  amount_discount,
  amount_net,
  valid_until,
  salesperson_end_user_id,
  created_at,
  updated_at,
  notes,
  payment_terms,
  amount_total AS total,
  quote_type,
  delivery_forecast,
  payment_method_id,
  order_number,
  converted_at
FROM vw_mod_comercial_proposals;

-- 5. Create function to generate production orders from a quote
CREATE OR REPLACE FUNCTION public.generate_production_orders_from_quote(p_quote_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote RECORD;
  v_item RECORD;
  v_count INTEGER := 0;
  v_customer_name TEXT;
  v_dof_number TEXT;
  v_dof_color_tag TEXT;
BEGIN
  -- Get quote details
  SELECT id, hub_company_id, customer_id, payment_terms
  INTO v_quote
  FROM mod_crm.mod_crm_quotes
  WHERE id = p_quote_id;

  IF v_quote IS NULL THEN
    RAISE EXCEPTION 'Orçamento não encontrado: %', p_quote_id;
  END IF;

  -- Get customer name
  SELECT name INTO v_customer_name
  FROM mod_crm.mod_crm_customers
  WHERE id = v_quote.customer_id;

  -- Loop through quote items
  FOR v_item IN
    SELECT qi.id, qi.product_id, qi.product_name, qi.quantity, qi.dof_lote_id, qi.unit
    FROM mod_crm.mod_crm_quote_items qi
    WHERE qi.quote_id = p_quote_id
  LOOP
    -- Get DOF info if available
    v_dof_number := NULL;
    v_dof_color_tag := NULL;
    IF v_item.dof_lote_id IS NOT NULL THEN
      SELECT dof_number, color_tag
      INTO v_dof_number, v_dof_color_tag
      FROM mod_erp_stock_dof_lotes
      WHERE id = v_item.dof_lote_id;
    END IF;

    -- Insert production order
    INSERT INTO mod_production.orders (
      id,
      hub_company_id,
      mod_quote_id,
      mod_customer_id,
      product_name,
      quantity,
      status,
      payment_terms,
      dof_lote_id,
      dof_number,
      dof_color_tag,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      v_quote.hub_company_id,
      p_quote_id,
      v_quote.customer_id,
      v_item.product_name,
      v_item.quantity,
      'pendente',
      v_quote.payment_terms,
      v_item.dof_lote_id,
      v_dof_number,
      v_dof_color_tag,
      now(),
      now()
    );

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;