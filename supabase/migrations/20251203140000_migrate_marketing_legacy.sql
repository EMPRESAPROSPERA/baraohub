-- Migração: Marketing Legacy para mod_marketing_*
-- Renomeia tabelas antigas e ajusta hub_company_id

-- 1. Leads -> mod_marketing_leads
ALTER TABLE public.leads RENAME TO mod_marketing_leads;

-- Garantir hub_company_id NOT NULL (já verificado que não há nulos)
ALTER TABLE public.mod_marketing_leads 
  ALTER COLUMN hub_company_id SET NOT NULL;

-- Index
CREATE INDEX IF NOT EXISTS idx_mod_marketing_leads_hub_company_id 
  ON public.mod_marketing_leads(hub_company_id);

-- RLS
DROP POLICY IF EXISTS "Users can access leads from their company" ON public.mod_marketing_leads;
DROP POLICY IF EXISTS "Users can insert leads from their company" ON public.mod_marketing_leads;
DROP POLICY IF EXISTS "Users can update leads from their company" ON public.mod_marketing_leads;
DROP POLICY IF EXISTS "Users can delete leads from their company" ON public.mod_marketing_leads;

CREATE POLICY "Users can access mod_marketing_leads from their hub company"
  ON public.mod_marketing_leads 
  FOR ALL
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

-- 2. Marketing Landing Pages -> mod_marketing_landing_pages
ALTER TABLE public.marketing_landing_pages RENAME TO mod_marketing_landing_pages;

-- Adicionar hub_company_id se não existir
ALTER TABLE public.mod_marketing_landing_pages 
  ADD COLUMN IF NOT EXISTS hub_company_id UUID REFERENCES public.core_hub_companies(id);

-- Se a tabela estiver vazia, podemos setar NOT NULL direto.
-- Se tiver dados, precisaria popular. Como verifiquei que está vazia (count=0), é seguro.
ALTER TABLE public.mod_marketing_landing_pages 
  ALTER COLUMN hub_company_id SET NOT NULL;

-- Index
CREATE INDEX IF NOT EXISTS idx_mod_marketing_landing_pages_hub_company_id 
  ON public.mod_marketing_landing_pages(hub_company_id);

-- RLS
DROP POLICY IF EXISTS "Users can access marketing_landing_pages from their company" ON public.mod_marketing_landing_pages;

CREATE POLICY "Users can access mod_marketing_landing_pages from their hub company"
  ON public.mod_marketing_landing_pages 
  FOR ALL
  USING (hub_company_id IN (
    SELECT company_id FROM public.core_user_companies WHERE user_id = auth.uid()
  ));

-- 3. Marketing Leads (Legacy/Deprecated) -> mod_marketing_leads_deprecated
ALTER TABLE public.marketing_leads RENAME TO mod_marketing_leads_deprecated;

-- Comentários
COMMENT ON TABLE public.mod_marketing_leads IS 'Módulo Marketing: Leads (antiga tabela leads)';
COMMENT ON TABLE public.mod_marketing_landing_pages IS 'Módulo Marketing: Landing Pages';
COMMENT ON TABLE public.mod_marketing_leads_deprecated IS 'Tabela depreciada de leads de marketing (vazia)';

