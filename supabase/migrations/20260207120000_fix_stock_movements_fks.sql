-- Add FK comments to vw_mod_stock_movements to enable PostgREST embedding
-- This tells Supabase that these columns relate to the specified views/tables

COMMENT ON COLUMN public.vw_mod_stock_movements.product_id IS 'FKey:vw_mod_stock_catalog_items.id';
COMMENT ON COLUMN public.vw_mod_stock_movements.dof_carga_id IS 'FKey:vw_mod_stock_dof_items.id';
COMMENT ON COLUMN public.vw_mod_stock_movements.user_id IS 'FKey:auth.users.id';
