-- Drop views if they exist to allow clean recreation
DROP VIEW IF EXISTS public.vw_mod_stock_standard_dimensions CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_standard_lengths CASCADE;

-- Create views in public schema to expose mod_stock tables
CREATE OR REPLACE VIEW public.vw_mod_stock_standard_dimensions AS
SELECT 
    id,
    hub_company_id,
    width,
    thickness,
    label,
    is_active,
    created_at
FROM mod_stock.standard_dimensions;

CREATE OR REPLACE VIEW public.vw_mod_stock_standard_lengths AS
SELECT 
    id,
    hub_company_id,
    length,
    label,
    is_active,
    created_at
FROM mod_stock.standard_lengths;

-- Grant permissions (Supabase usually handles this for public views, but good to be explicit for authenticated)
GRANT SELECT ON public.vw_mod_stock_standard_dimensions TO authenticated;
GRANT SELECT ON public.vw_mod_stock_standard_lengths TO authenticated;

-- Comment on views
COMMENT ON VIEW public.vw_mod_stock_standard_dimensions IS 'Exposes standard dimensions (bitolas) from mod_stock';
COMMENT ON VIEW public.vw_mod_stock_standard_lengths IS 'Exposes standard lengths from mod_stock';
