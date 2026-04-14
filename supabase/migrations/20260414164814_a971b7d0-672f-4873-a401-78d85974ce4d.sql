-- Recriar vw_mod_comercial_proposals para incluir campos extras da tabela base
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
  payment_method_id
FROM mod_crm.mod_crm_quotes;

-- Recriar vw_mod_crm_proposals para incluir os novos campos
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
  payment_method_id
FROM vw_mod_comercial_proposals;