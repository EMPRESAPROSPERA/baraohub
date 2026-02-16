-- ============================================================================
-- EXPOSE STOCK LENGTH DISTRIBUTION
-- Goal: Allow frontend to access mod_stock.stock_length_distribution via Public View
-- ============================================================================

BEGIN;

-- 1. Ensure Table Exists (it might be mod_stock.stock_length_distribution OR public.mod_stock_comprimentos_legacy)
-- We need to act carefully. Based on previous logs, I used 'mod_stock.stock_length_distribution'
-- Let's define the view.

DO $$
BEGIN
    -- Check if target table exists in mod_stock schema
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'mod_stock' AND table_name = 'stock_length_distribution') THEN
        
        -- Create View
        EXECUTE 'CREATE OR REPLACE VIEW public.vw_mod_stock_length_distribution WITH (security_invoker = true) AS 
                 SELECT * FROM mod_stock.stock_length_distribution;';
                 
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_length_distribution TO authenticated;';
        
    -- Check if it exists as legacy table in public or mod_stock (fallback)
    ELSIF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'mod_stock_comprimentos_legacy') THEN
        
         -- Create View mapping to legacy
         EXECUTE 'CREATE OR REPLACE VIEW public.vw_mod_stock_length_distribution WITH (security_invoker = true) AS 
                  SELECT * FROM public.mod_stock_comprimentos_legacy;';
                  
         EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_length_distribution TO authenticated;';
         
    ELSE
        -- Create the table properly if it doesn't exist at all
        CREATE TABLE IF NOT EXISTS mod_stock.stock_length_distribution (
            id uuid NOT NULL DEFAULT gen_random_uuid(),
            hub_company_id uuid NULL,
            product_id uuid NULL,
            length numeric NULL,
            quantity integer NULL DEFAULT 0,
            created_at timestamp with time zone NULL DEFAULT now(),
            updated_at timestamp with time zone NULL DEFAULT now(),
            CONSTRAINT stock_length_distribution_pkey PRIMARY KEY (id)
        );
        
        GRANT ALL ON mod_stock.stock_length_distribution TO postgres, service_role;
        GRANT SELECT, INSERT, UPDATE, DELETE ON mod_stock.stock_length_distribution TO authenticated;

        -- Create View
        EXECUTE 'CREATE OR REPLACE VIEW public.vw_mod_stock_length_distribution WITH (security_invoker = true) AS 
                 SELECT * FROM mod_stock.stock_length_distribution;';
                 
        EXECUTE 'GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_length_distribution TO authenticated;';
    END IF;
END $$;

-- 2. Ensure Alias View for Legacy Compat (if code expects vw_mod_stock_comprimentos_legacy)
CREATE OR REPLACE VIEW public.vw_mod_stock_comprimentos_legacy AS
SELECT * FROM public.vw_mod_stock_length_distribution;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_comprimentos_legacy TO authenticated;

COMMIT;
