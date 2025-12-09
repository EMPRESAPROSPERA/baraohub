-- ============================================================================
-- Migração: Criar views de compatibilidade
-- Data: 2025-12-09
-- Descrição: Views que mapeiam mod_comercial_contacts para as tabelas antigas
--            para manter compatibilidade com código existente
-- ============================================================================

-- ========================================================================
-- 1. VIEW: vw_marketing_leads (compatível com mod_marketing_leads)
-- ========================================================================
CREATE OR REPLACE VIEW vw_marketing_leads AS
SELECT 
    id,
    name,
    email,
    phone,
    source,
    CASE status
        WHEN 'prospect' THEN 'new'
        WHEN 'lead' THEN 'contacted'
        WHEN 'qualified' THEN 'qualified'
        WHEN 'customer' THEN 'converted'
        WHEN 'lost' THEN 'lost'
        ELSE 'new'
    END as status,
    interest,
    budget_range,
    assigned_to,
    campaign_id as campaign_id,
    landing_page_id,
    hub_company_id,
    hub_unit_id,
    company_id,
    notes,
    created_at,
    updated_at
FROM mod_comercial_contacts
WHERE is_active = true
AND (
    metadata->>'original_table' IN ('mod_marketing_leads', NULL)
    OR source IN ('google_ads', 'meta_ads', 'landing_page', 'organic')
);

COMMENT ON VIEW vw_marketing_leads IS 'View de compatibilidade para mod_marketing_leads - Use mod_comercial_contacts diretamente';

-- ========================================================================
-- 2. VIEW: vw_commercial_leads (compatível com commercial_leads)
-- ========================================================================
CREATE OR REPLACE VIEW vw_commercial_leads AS
SELECT 
    id,
    company_id,
    COALESCE(phone, '') as phone,
    name,
    email,
    document,
    CASE entity_type
        WHEN 'PF' THEN 'individual'
        WHEN 'PJ' THEN 'company'
        ELSE 'individual'
    END as lead_type,
    COALESCE(source, 'whatsapp') as source,
    CASE status
        WHEN 'prospect' THEN 'lead'
        WHEN 'lead' THEN 'lead'
        WHEN 'qualified' THEN 'qualified'
        WHEN 'proposal' THEN 'proposal'
        WHEN 'negotiation' THEN 'negotiation'
        WHEN 'customer' THEN 'won'
        WHEN 'lost' THEN 'lost'
        ELSE 'lead'
    END as stage,
    owner_id,
    COALESCE(estimated_value, 0) as value,
    priority,
    notes,
    created_at,
    updated_at,
    last_contact_at
FROM mod_comercial_contacts
WHERE is_active = true
AND (
    metadata->>'original_table' IN ('commercial_leads', NULL)
    OR source = 'whatsapp'
);

COMMENT ON VIEW vw_commercial_leads IS 'View de compatibilidade para commercial_leads - Use mod_comercial_contacts diretamente';

-- ========================================================================
-- 3. VIEW: vw_crm_deals (compatível com mod_comercial_crm_deals)
-- ========================================================================
CREATE OR REPLACE VIEW vw_crm_deals AS
SELECT 
    COALESCE(
        (metadata->>'original_deal_id')::uuid,
        id
    ) as id,
    name as title,
    notes as description,
    CASE status
        WHEN 'prospect' THEN 'lead'
        WHEN 'lead' THEN 'lead'
        WHEN 'qualified' THEN 'qualified'
        WHEN 'proposal' THEN 'proposal'
        WHEN 'negotiation' THEN 'negotiation'
        WHEN 'customer' THEN 'won'
        WHEN 'lost' THEN 'lost'
        ELSE 'lead'
    END as stage,
    COALESCE(estimated_value, 0) as value,
    priority,
    assigned_to,
    company_id,
    (metadata->>'funnel_id')::uuid as funnel_id,
    created_by as created_by,
    hub_company_id,
    scope_set_id,
    is_global,
    effective_scope,
    jsonb_build_object(
        'name', name,
        'email', email,
        'phone', phone,
        'document', document,
        'source', source,
        'interest', interest,
        'budget_range', budget_range
    ) as client_data,
    metadata as proposal_data,
    tags,
    type,
    created_at,
    updated_at,
    converted_at as actual_close_date,
    NULL as estimated_close_date,
    NULL as legacy_id,
    NULL as legacy_source,
    NULL as origin_deal_id
FROM mod_comercial_contacts
WHERE is_active = true
AND status IN ('lead', 'qualified', 'proposal', 'negotiation', 'customer', 'lost');

COMMENT ON VIEW vw_crm_deals IS 'View de compatibilidade para mod_comercial_crm_deals - Use mod_comercial_contacts diretamente';

-- ========================================================================
-- 4. VIEW: vw_clientes (compatível com mod_comercial_clientes)
-- ========================================================================
CREATE OR REPLACE VIEW vw_clientes AS
SELECT 
    id,
    name,
    document,
    phone,
    email,
    address,
    street_type,
    street_name,
    number,
    block,
    lot,
    neighborhood,
    condominium,
    km,
    city,
    CASE entity_type
        WHEN 'PF' THEN 'PF'
        WHEN 'PJ' THEN 'PJ'
        ELSE 'PF'
    END as customer_type,
    hub_company_id,
    hub_unit_id,
    company_id,
    is_active,
    created_at,
    updated_at
FROM mod_comercial_contacts
WHERE is_active = true
AND status = 'customer'
AND (
    metadata->>'original_table' IN ('mod_comercial_clientes', 'customers', NULL)
    OR entity_type IN ('PF', 'PJ')
);

COMMENT ON VIEW vw_clientes IS 'View de compatibilidade para mod_comercial_clientes - Use mod_comercial_contacts diretamente';

-- ========================================================================
-- 5. VIEW: vw_customers (compatível com customers legado)
-- ========================================================================
CREATE OR REPLACE VIEW vw_customers AS
SELECT 
    id,
    company_id,
    name,
    document,
    phone,
    email,
    address,
    created_at,
    updated_at
FROM mod_comercial_contacts
WHERE is_active = true
AND status = 'customer'
AND (
    metadata->>'original_table' = 'customers'
    OR metadata->>'original_table' IS NULL
);

COMMENT ON VIEW vw_customers IS 'View de compatibilidade para customers (legado) - Use mod_comercial_contacts diretamente';

-- ========================================================================
-- 6. GRANT PERMISSIONS
-- ========================================================================
GRANT SELECT ON vw_marketing_leads TO authenticated;
GRANT SELECT ON vw_commercial_leads TO authenticated;
GRANT SELECT ON vw_crm_deals TO authenticated;
GRANT SELECT ON vw_clientes TO authenticated;
GRANT SELECT ON vw_customers TO authenticated;

