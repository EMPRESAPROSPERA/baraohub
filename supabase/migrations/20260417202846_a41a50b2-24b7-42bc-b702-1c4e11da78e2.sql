ALTER TABLE public.mod_comercial_pdf_templates
ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;