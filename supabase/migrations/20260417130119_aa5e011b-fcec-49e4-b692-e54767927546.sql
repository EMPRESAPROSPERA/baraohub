
CREATE OR REPLACE RULE vw_mod_finance_transactions_insert AS
ON INSERT TO public.vw_mod_finance_transactions DO INSTEAD
  INSERT INTO mod_finance.transactions (
    id, hub_company_id, date, type, amount, description,
    chart_account_id, cost_center_id, payment_method_id,
    bank_account_id, customer_supplier_id, payment_date,
    status, document_number, created_at, updated_at
  )
  VALUES (
    COALESCE(NEW.id, gen_random_uuid()),
    NEW.hub_company_id, NEW.date, NEW.type, NEW.amount, NEW.description,
    NEW.chart_account_id, NEW.cost_center_id, NEW.payment_method_id,
    NEW.bank_account_id, NEW.customer_supplier_id, NEW.payment_date,
    COALESCE(NEW.status, 'pago'), NEW.document_number,
    COALESCE(NEW.created_at, now()), COALESCE(NEW.updated_at, now())
  )
  RETURNING
    id, hub_company_id, NULL::uuid AS hub_unit_id, date, type,
    NULL::text AS account, amount, NULL::text AS source_ref, description,
    chart_account_id, cost_center_id, bank_account_id, payment_method_id,
    customer_supplier_id, payment_date, status,
    NULL::text AS recurrence_type, NULL::date AS recurrence_end_date,
    document_number, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_finance_transactions_update AS
ON UPDATE TO public.vw_mod_finance_transactions DO INSTEAD
  UPDATE mod_finance.transactions SET
    date = NEW.date,
    type = NEW.type,
    amount = NEW.amount,
    description = NEW.description,
    chart_account_id = NEW.chart_account_id,
    cost_center_id = NEW.cost_center_id,
    payment_method_id = NEW.payment_method_id,
    bank_account_id = NEW.bank_account_id,
    customer_supplier_id = NEW.customer_supplier_id,
    payment_date = NEW.payment_date,
    status = NEW.status,
    document_number = NEW.document_number,
    updated_at = now()
  WHERE id = OLD.id
  RETURNING
    id, hub_company_id, NULL::uuid AS hub_unit_id, date, type,
    NULL::text AS account, amount, NULL::text AS source_ref, description,
    chart_account_id, cost_center_id, bank_account_id, payment_method_id,
    customer_supplier_id, payment_date, status,
    NULL::text AS recurrence_type, NULL::date AS recurrence_end_date,
    document_number, created_at, updated_at;

CREATE OR REPLACE RULE vw_mod_finance_transactions_delete AS
ON DELETE TO public.vw_mod_finance_transactions DO INSTEAD
  DELETE FROM mod_finance.transactions WHERE id = OLD.id
  RETURNING
    id, hub_company_id, NULL::uuid AS hub_unit_id, date, type,
    NULL::text AS account, amount, NULL::text AS source_ref, description,
    chart_account_id, cost_center_id, bank_account_id, payment_method_id,
    customer_supplier_id, payment_date, status,
    NULL::text AS recurrence_type, NULL::date AS recurrence_end_date,
    document_number, created_at, updated_at;
