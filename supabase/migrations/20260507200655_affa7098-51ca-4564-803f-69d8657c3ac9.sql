
DO $$
DECLARE
  o RECORD; v_quote_id uuid; v_quote RECORD;
BEGIN
  FOR o IN SELECT id, issue_notes, crm_quote_id, hub_company_id FROM mod_production.orders
           WHERE (issue_notes LIKE '%[CRM_QUOTE:%' OR issue_notes LIKE '%[CRM_QUOTE_V2:%')
              OR crm_quote_id IS NULL
  LOOP
    v_quote_id := o.crm_quote_id;
    IF v_quote_id IS NULL THEN
      v_quote_id := (regexp_match(o.issue_notes, '\[CRM_QUOTE(?:_V2)?:([0-9a-f-]{36})\]'))[1]::uuid;
    END IF;
    IF v_quote_id IS NULL THEN CONTINUE; END IF;
    SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = v_quote_id;
    IF NOT FOUND THEN CONTINUE; END IF;

    UPDATE mod_production.orders SET
      crm_quote_id = COALESCE(crm_quote_id, v_quote_id),
      customer_id = COALESCE(customer_id, v_quote.customer_id),
      mod_customer_id = COALESCE(mod_customer_id, v_quote.customer_id),
      expected_finish_date = COALESCE(expected_finish_date, v_quote.delivery_forecast, (v_quote.created_at::date + INTERVAL '15 days')::date),
      payment_terms = COALESCE(payment_terms, v_quote.payment_terms),
      issue_notes = NULLIF(regexp_replace(COALESCE(issue_notes,''), '\[CRM_QUOTE(?:_V2)?:[^\]]+\]', '', 'g'), ''),
      updated_at = now()
    WHERE id = o.id;

    IF NOT EXISTS (SELECT 1 FROM mod_production.order_steps WHERE production_order_id = o.id) THEN
      INSERT INTO mod_production.order_steps (production_order_id, hub_company_id, step_name, step_order, is_completed) VALUES
        (o.id, o.hub_company_id, 'Conferência do pedido', 1, false),
        (o.id, o.hub_company_id, 'Corte', 2, false),
        (o.id, o.hub_company_id, 'Montagem', 3, false),
        (o.id, o.hub_company_id, 'Lixamento', 4, false),
        (o.id, o.hub_company_id, 'Acabamento', 5, false),
        (o.id, o.hub_company_id, 'Pintura/Verniz', 6, false),
        (o.id, o.hub_company_id, 'Revisão', 7, false),
        (o.id, o.hub_company_id, 'Qualidade', 8, false);
    END IF;
  END LOOP;
END $$;
