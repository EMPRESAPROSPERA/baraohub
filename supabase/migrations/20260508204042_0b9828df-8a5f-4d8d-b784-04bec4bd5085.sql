CREATE OR REPLACE VIEW public.vw_mod_finance_transactions AS
SELECT 
    id,
    hub_company_id,
    hub_unit_id,
    date,
    type,
    account,
    amount,
    source_ref,
    description,
    chart_account_id,
    cost_center_id,
    bank_account_id,
    payment_method_id,
    customer_supplier_id,
    payment_date,
    status,
    recurrence_type,
    recurrence_end_date,
    document_number,
    created_at,
    updated_at
FROM mod_finance.cash_entries;