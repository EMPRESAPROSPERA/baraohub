DROP VIEW IF EXISTS public.vw_mod_crm_customers CASCADE;

CREATE VIEW public.vw_mod_crm_customers AS
SELECT id,
    name,
    document,
    phone,
    email,
    address,
    city,
    state,
    zip_code,
    neighborhood,
    street_type,
    street_name,
    number,
    complement,
    reference,
    customer_type,
    hub_company_id,
    hub_unit_id,
    is_active,
    phone_secondary,
    phone_type,
    phone_whatsapp,
    phone_secondary_type,
    phone_secondary_whatsapp,
    block,
    lot,
    condominium,
    km,
    created_at,
    updated_at,
    COALESCE(NULLIF(concat_ws(', '::text, NULLIF(concat_ws(' '::text, street_type, street_name), ''::text), NULLIF(number, ''::text), NULLIF(neighborhood, ''::text), NULLIF(city, ''::text), NULLIF(state, ''::text)), ''::text), address, ''::text) AS full_address
FROM mod_crm.customers;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_crm_customers TO authenticated;
GRANT SELECT ON public.vw_mod_crm_customers TO anon;