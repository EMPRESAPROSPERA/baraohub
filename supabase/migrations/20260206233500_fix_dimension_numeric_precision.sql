-- Migration: Fix Dimension Numeric Precision (Final)
-- Description: Increases the precision of length, width, and thickness columns in mod_stock.product_dimension_balances
--              from likely NUMERIC(3,1) to NUMERIC(10,2) to support larger dimensions without overflow.
--              Includes dropping dependent views. Does NOT touch dof_items to avoid unrelated dependency hell.

BEGIN;

-- 1. Drop dependent views for product_dimension_balances
DROP VIEW IF EXISTS public.vw_mod_stock_standard_lengths CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_dimension_balances CASCADE;
DROP VIEW IF EXISTS public.vw_mod_stock_length_distribution CASCADE;
DROP VIEW IF EXISTS public.vw_mod_estoque_produto_comprimento CASCADE;

DO $$
BEGIN
    -- 2. Alter length
    ALTER TABLE IF EXISTS mod_stock.product_dimension_balances
    ALTER COLUMN length TYPE NUMERIC(10,2);

    -- 3. Alter width
    ALTER TABLE IF EXISTS mod_stock.product_dimension_balances
    ALTER COLUMN width TYPE NUMERIC(10,2);

    -- 4. Alter thickness
    ALTER TABLE IF EXISTS mod_stock.product_dimension_balances
    ALTER COLUMN thickness TYPE NUMERIC(10,2);    
END $$;

-- 5. Recreate Views

-- vw_mod_stock_dimension_balances
CREATE OR REPLACE VIEW public.vw_mod_stock_dimension_balances
WITH (security_invoker=true)
AS SELECT
    id,
    product_id,
    length,
    quantity,
    created_at,
    updated_at,
    hub_company_id,
    width,
    thickness
FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_dimension_balances TO authenticated;
GRANT ALL ON public.vw_mod_stock_dimension_balances TO service_role;

-- vw_mod_stock_standard_lengths (Legacy view)
CREATE OR REPLACE VIEW public.vw_mod_stock_standard_lengths
WITH (security_invoker=true)
AS SELECT
    id,
    product_id,
    length,
    quantity,
    created_at,
    updated_at,
    hub_company_id
FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_standard_lengths TO authenticated;
GRANT ALL ON public.vw_mod_stock_standard_lengths TO service_role;

-- vw_mod_stock_length_distribution
CREATE OR REPLACE VIEW public.vw_mod_stock_length_distribution
WITH (security_invoker=true)
AS SELECT
    id,
    product_id,
    length,
    quantity,
    created_at,
    updated_at,
    hub_company_id,
    width,
    thickness
FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_stock_length_distribution TO authenticated;
GRANT ALL ON public.vw_mod_stock_length_distribution TO service_role;

-- vw_mod_estoque_produto_comprimento (Legacy View)
CREATE OR REPLACE VIEW public.vw_mod_estoque_produto_comprimento
WITH (security_invoker=true)
AS SELECT
    id,
    product_id,
    length,
    quantity,
    created_at,
    updated_at,
    hub_company_id
FROM mod_stock.product_dimension_balances;

GRANT ALL ON public.vw_mod_estoque_produto_comprimento TO authenticated;
GRANT ALL ON public.vw_mod_estoque_produto_comprimento TO service_role;

COMMIT;
