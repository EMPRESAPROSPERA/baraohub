DROP VIEW IF EXISTS public.vw_mod_finance_transactions;

CREATE OR REPLACE VIEW public.vw_mod_finance_transactions AS
SELECT 
    ce.id,
    ce.hub_company_id,
    ce.hub_unit_id,
    ce.date,
    ce.type,
    ce.account,
    ce.amount,
    ce.source_ref,
    ce.description,
    ce.chart_account_id,
    coa.name AS chart_account_name,
    coa.code AS chart_account_code,
    coa.dre_group,
    coa.cashflow_group,
    coa.type AS chart_account_type,
    coa.is_shared,
    coa.hub_company_id AS category_hub_company_id,
    ce.cost_center_id,
    cc.name AS cost_center_name,
    ce.bank_account_id,
    ba.bank_name AS bank_account_name,
    ce.payment_method_id,
    pm.name AS payment_method_name,
    ce.customer_supplier_id,
    ce.payment_date,
    ce.status,
    ce.recurrence_type,
    ce.recurrence_end_date,
    ce.document_number,
    ce.created_at,
    ce.updated_at
FROM mod_finance.cash_entries ce
LEFT JOIN mod_finance.chart_of_accounts coa ON ce.chart_account_id = coa.id
LEFT JOIN mod_finance.cost_centers cc ON ce.cost_center_id = cc.id
LEFT JOIN mod_finance.bank_accounts ba ON ce.bank_account_id = ba.id
LEFT JOIN mod_finance.payment_methods pm ON ce.payment_method_id = pm.id;