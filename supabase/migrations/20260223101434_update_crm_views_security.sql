-- 20260223101434_update_crm_views_security.sql
-- Hardening das views de CRM para Multi-tenancy

BEGIN;

-- 1. DROP views existentes para recriação com as novas opções de segurança
DROP VIEW IF EXISTS public.vw_mod_crm_quotes CASCADE;
DROP VIEW IF EXISTS public.vw_mod_crm_proposals CASCADE;

-- 2. Recriar vw_mod_crm_quotes com security_invoker
-- Isso garante que a view respeite as políticas de RLS da tabela base baseada no usuário que a chama
CREATE VIEW public.vw_mod_crm_quotes 
WITH (security_invoker = true) AS
SELECT 
    orcamentos.id,
    orcamentos.customer_id,
    orcamentos.hub_company_id,
    orcamentos.hub_unit_id,
    orcamentos.company_id,
    orcamentos.quote_type,
    orcamentos.status,
    orcamentos.document_number,
    orcamentos.gross_amount,
    orcamentos.discount_amount,
    orcamentos.net_amount,
    orcamentos.card_fee_amount,
    orcamentos.amount_to_receive,
    orcamentos.received_amount,
    orcamentos.total,
    orcamentos.salesperson_id,
    orcamentos.salesperson_name,
    orcamentos.payment_method_id,
    (orcamentos.payment_terms)::text AS payment_terms,
    orcamentos.valid_until,
    orcamentos.due_date,
    orcamentos.sale_date,
    orcamentos.sale_type,
    orcamentos.customer_name,
    orcamentos.customer_phone,
    orcamentos.customer_email,
    orcamentos.notes,
    orcamentos.pdf_url,
    orcamentos.financial_entry_id,
    orcamentos.created_at,
    orcamentos.updated_at,
    orcamentos.delivery_forecast
FROM mod_crm.orcamentos
UNION ALL
SELECT 
    orcamentos_propostas.id,
    orcamentos_propostas.customer_id,
    orcamentos_propostas.hub_company_id,
    orcamentos_propostas.hub_unit_id,
    orcamentos_propostas.company_id,
    orcamentos_propostas.quote_type,
    orcamentos_propostas.status,
    orcamentos_propostas.document_number,
    orcamentos_propostas.gross_amount,
    orcamentos_propostas.discount_amount,
    orcamentos_propostas.net_amount,
    orcamentos_propostas.card_fee_amount,
    orcamentos_propostas.amount_to_receive,
    orcamentos_propostas.received_amount,
    orcamentos_propostas.total,
    orcamentos_propostas.salesperson_id,
    orcamentos_propostas.salesperson_name,
    orcamentos_propostas.payment_method_id,
    orcamentos_propostas.payment_terms,
    orcamentos_propostas.valid_until,
    orcamentos_propostas.due_date,
    orcamentos_propostas.sale_date,
    orcamentos_propostas.sale_type,
    orcamentos_propostas.customer_name,
    orcamentos_propostas.customer_phone,
    orcamentos_propostas.customer_email,
    orcamentos_propostas.notes,
    orcamentos_propostas.pdf_url,
    orcamentos_propostas.financial_entry_id,
    orcamentos_propostas.created_at,
    orcamentos_propostas.updated_at,
    orcamentos_propostas.delivery_forecast
FROM mod_comercial.orcamentos_propostas;

-- 3. Recriar vw_mod_crm_proposals (alias ou cópia para compatibilidade)
CREATE VIEW public.vw_mod_crm_proposals 
WITH (security_invoker = true) AS
SELECT * FROM public.vw_mod_crm_quotes;

-- 4. Reforçar políticas de RLS nas tabelas base
-- mod_crm.orcamentos
DROP POLICY IF EXISTS "Enable access to authenticated users" ON mod_crm.orcamentos;
DROP POLICY IF EXISTS "Allow Select for Authenticated Proposals" ON mod_crm.orcamentos;

CREATE POLICY "mod_crm_orcamentos_tenant_isolation" ON mod_crm.orcamentos
    FOR ALL 
    TO authenticated
    USING (hub_company_id = (SELECT current_setting('request.jwt.claims', true)::jsonb->>'company_id')::uuid)
    WITH CHECK (hub_company_id = (SELECT current_setting('request.jwt.claims', true)::jsonb->>'company_id')::uuid);

-- mod_comercial.orcamentos_propostas
DROP POLICY IF EXISTS "mod_com_orc_propostas_access" ON mod_comercial.orcamentos_propostas;

CREATE POLICY "mod_comercial_proposals_tenant_isolation" ON mod_comercial.orcamentos_propostas
    FOR ALL 
    TO authenticated
    USING (hub_company_id = (SELECT current_setting('request.jwt.claims', true)::jsonb->>'company_id')::uuid)
    WITH CHECK (hub_company_id = (SELECT current_setting('request.jwt.claims', true)::jsonb->>'company_id')::uuid);

-- 5. Garantir que as views tenham permissões para o papel authenticated
GRANT SELECT ON public.vw_mod_crm_quotes TO authenticated;
GRANT SELECT ON public.vw_mod_crm_proposals TO authenticated;

COMMIT;
