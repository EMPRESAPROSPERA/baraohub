-- Atualizar a view base para incluir o alias sale_date
CREATE OR REPLACE VIEW public.vw_mod_comercial_proposals AS
 SELECT id,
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
    converted_at,
    converted_at AS sale_date -- Alias para compatibilidade com dashboard
   FROM mod_crm.mod_crm_quotes;

-- Atualizar a view de proposta para incluir sale_date
CREATE OR REPLACE VIEW public.vw_mod_crm_proposals AS
 SELECT id,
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
    converted_at,
    converted_at AS sale_date -- Alias para compatibilidade
   FROM vw_mod_comercial_proposals;

-- Criar vw_mod_crm_quotes como sinônimo (alguns hooks usam esse nome)
CREATE OR REPLACE VIEW public.vw_mod_crm_quotes AS
 SELECT * FROM public.vw_mod_crm_proposals;
