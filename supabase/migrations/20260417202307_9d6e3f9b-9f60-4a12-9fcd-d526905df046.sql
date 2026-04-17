-- Create editable PDF templates table for Comercial module
CREATE TABLE IF NOT EXISTS public.mod_comercial_pdf_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_company_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'canvas',
  category text,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_default boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_pdf_templates_company
  ON public.mod_comercial_pdf_templates(hub_company_id);

CREATE INDEX IF NOT EXISTS idx_mod_comercial_pdf_templates_company_category
  ON public.mod_comercial_pdf_templates(hub_company_id, category);

-- Reuse standard updated_at trigger function (public.update_updated_at_column already exists in this project pattern; create if missing)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mod_comercial_pdf_templates_updated_at ON public.mod_comercial_pdf_templates;
CREATE TRIGGER trg_mod_comercial_pdf_templates_updated_at
BEFORE UPDATE ON public.mod_comercial_pdf_templates
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS
ALTER TABLE public.mod_comercial_pdf_templates ENABLE ROW LEVEL SECURITY;

-- Multi-tenant isolation policy (same pattern as *_hub_isolation policies)
DROP POLICY IF EXISTS mod_comercial_pdf_templates_hub_isolation ON public.mod_comercial_pdf_templates;
CREATE POLICY mod_comercial_pdf_templates_hub_isolation
ON public.mod_comercial_pdf_templates
FOR ALL
USING (
  (hub_company_id IN (
    SELECT core_user_companies.company_id
    FROM core.core_user_companies
    WHERE core_user_companies.user_id = auth.uid()
  ))
  OR EXISTS (
    SELECT 1 FROM core.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])
  )
)
WITH CHECK (
  (hub_company_id IN (
    SELECT core_user_companies.company_id
    FROM core.core_user_companies
    WHERE core_user_companies.user_id = auth.uid()
  ))
  OR EXISTS (
    SELECT 1 FROM core.profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.role = ANY (ARRAY['superadmin'::core_user_role, 'admin'::core_user_role])
  )
);