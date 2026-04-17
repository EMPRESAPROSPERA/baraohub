-- Recreate vw_mod_comercial_pdf_templates to point at the new public.mod_comercial_pdf_templates table
DROP VIEW IF EXISTS public.vw_mod_comercial_pdf_templates CASCADE;

CREATE VIEW public.vw_mod_comercial_pdf_templates
WITH (security_invoker = on) AS
SELECT 
  id,
  hub_company_id,
  name,
  description,
  content,
  type,
  category,
  is_active,
  is_default,
  created_by,
  created_at,
  updated_at
FROM public.mod_comercial_pdf_templates;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_comercial_pdf_templates TO authenticated;