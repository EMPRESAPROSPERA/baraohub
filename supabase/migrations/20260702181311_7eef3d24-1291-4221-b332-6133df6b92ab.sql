
CREATE OR REPLACE RULE vw_mod_finance_transactions_insert AS
ON INSERT TO public.vw_mod_finance_transactions
DO INSTEAD
INSERT INTO mod_finance.cash_entries (
  id, hub_company_id, hub_unit_id, date, type, account, amount, source_ref,
  description, chart_account_id, cost_center_id, bank_account_id,
  payment_method_id, customer_supplier_id, payment_date, status,
  recurrence_type, recurrence_end_date, document_number, created_at, updated_at
) VALUES (
  COALESCE(NEW.id, gen_random_uuid()), NEW.hub_company_id, NEW.hub_unit_id, NEW.date, NEW.type, NEW.account, NEW.amount, NEW.source_ref,
  NEW.description, NEW.chart_account_id, NEW.cost_center_id, NEW.bank_account_id,
  NEW.payment_method_id, NEW.customer_supplier_id, NEW.payment_date, COALESCE(NEW.status, 'pago'),
  NEW.recurrence_type, NEW.recurrence_end_date, NEW.document_number,
  COALESCE(NEW.created_at, now()), COALESCE(NEW.updated_at, now())
)
RETURNING
  cash_entries.id, cash_entries.hub_company_id, cash_entries.hub_unit_id,
  cash_entries.date, cash_entries.type, cash_entries.account, cash_entries.amount,
  cash_entries.source_ref, cash_entries.description, cash_entries.chart_account_id,
  NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::boolean, NULL::uuid,
  cash_entries.cost_center_id, NULL::text,
  cash_entries.bank_account_id, NULL::text,
  cash_entries.payment_method_id, NULL::text,
  cash_entries.customer_supplier_id, cash_entries.payment_date, cash_entries.status,
  cash_entries.recurrence_type, cash_entries.recurrence_end_date, cash_entries.document_number,
  cash_entries.created_at, cash_entries.updated_at;

CREATE OR REPLACE RULE vw_mod_finance_transactions_update AS
ON UPDATE TO public.vw_mod_finance_transactions
DO INSTEAD
UPDATE mod_finance.cash_entries SET
  hub_company_id = NEW.hub_company_id,
  hub_unit_id = NEW.hub_unit_id,
  date = NEW.date,
  type = NEW.type,
  account = NEW.account,
  amount = NEW.amount,
  source_ref = NEW.source_ref,
  description = NEW.description,
  chart_account_id = NEW.chart_account_id,
  cost_center_id = NEW.cost_center_id,
  bank_account_id = NEW.bank_account_id,
  payment_method_id = NEW.payment_method_id,
  customer_supplier_id = NEW.customer_supplier_id,
  payment_date = NEW.payment_date,
  status = NEW.status,
  recurrence_type = NEW.recurrence_type,
  recurrence_end_date = NEW.recurrence_end_date,
  document_number = NEW.document_number,
  updated_at = now()
WHERE cash_entries.id = OLD.id
RETURNING
  cash_entries.id, cash_entries.hub_company_id, cash_entries.hub_unit_id,
  cash_entries.date, cash_entries.type, cash_entries.account, cash_entries.amount,
  cash_entries.source_ref, cash_entries.description, cash_entries.chart_account_id,
  NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::boolean, NULL::uuid,
  cash_entries.cost_center_id, NULL::text,
  cash_entries.bank_account_id, NULL::text,
  cash_entries.payment_method_id, NULL::text,
  cash_entries.customer_supplier_id, cash_entries.payment_date, cash_entries.status,
  cash_entries.recurrence_type, cash_entries.recurrence_end_date, cash_entries.document_number,
  cash_entries.created_at, cash_entries.updated_at;

CREATE OR REPLACE RULE vw_mod_finance_transactions_delete AS
ON DELETE TO public.vw_mod_finance_transactions
DO INSTEAD
DELETE FROM mod_finance.cash_entries WHERE cash_entries.id = OLD.id
RETURNING
  cash_entries.id, cash_entries.hub_company_id, cash_entries.hub_unit_id,
  cash_entries.date, cash_entries.type, cash_entries.account, cash_entries.amount,
  cash_entries.source_ref, cash_entries.description, cash_entries.chart_account_id,
  NULL::text, NULL::text, NULL::text, NULL::text, NULL::text, NULL::boolean, NULL::uuid,
  cash_entries.cost_center_id, NULL::text,
  cash_entries.bank_account_id, NULL::text,
  cash_entries.payment_method_id, NULL::text,
  cash_entries.customer_supplier_id, cash_entries.payment_date, cash_entries.status,
  cash_entries.recurrence_type, cash_entries.recurrence_end_date, cash_entries.document_number,
  cash_entries.created_at, cash_entries.updated_at;
