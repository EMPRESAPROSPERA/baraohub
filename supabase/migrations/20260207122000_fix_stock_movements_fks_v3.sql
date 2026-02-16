-- Revert FK comments to point to public views, explicitly including schema
COMMENT ON COLUMN public.vw_mod_stock_movements.product_id IS 'FKey:public.vw_mod_stock_catalog_items.id';
COMMENT ON COLUMN public.vw_mod_stock_movements.dof_carga_id IS 'FKey:public.vw_mod_stock_dof_items.id';
COMMENT ON COLUMN public.vw_mod_stock_movements.user_id IS 'FKey:auth.users.id';
