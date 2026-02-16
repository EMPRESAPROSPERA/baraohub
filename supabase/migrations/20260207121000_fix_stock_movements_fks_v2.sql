-- Update FK comments to point to base tables instead of views
-- PostgREST resolves relationships better when pointing to tables with actual PK constraints.

COMMENT ON COLUMN public.vw_mod_stock_movements.product_id IS 'FKey:mod_stock.catalog_items.id';
COMMENT ON COLUMN public.vw_mod_stock_movements.dof_carga_id IS 'FKey:mod_stock.dof_items.id';
-- auth.users is correct
COMMENT ON COLUMN public.vw_mod_stock_movements.user_id IS 'FKey:auth.users.id';
