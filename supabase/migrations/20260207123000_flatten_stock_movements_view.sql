-- Reconstruct vw_mod_stock_movements as a flattened view
-- This avoids "Could not find relationship" 400 errors by doing the joins in SQL

DROP VIEW IF EXISTS public.vw_mod_stock_movements CASCADE;

CREATE VIEW public.vw_mod_stock_movements AS
SELECT
    sm.id,
    sm.product_id,
    sm.user_id,
    sm.movement_type,
    sm.quantity,
    sm.reason,
    sm.order_reference,
    sm.created_at,
    sm.predicted_quantity,
    sm.realized_quantity,
    sm.variance,
    sm.scanned_at,
    sm.unit_price,
    sm.total_amount,
    sm.cost_center,
    sm.location,
    sm.hub_company_id,
    sm.dof_carga_id,
    sm.length,
    sm.width,
    sm.thickness,
    -- Flattened Product Info
    ci.name as product_name,
    ci.sku as product_sku,
    ci.unit_of_measure as product_uom,
    -- Flattened DOF Info
    di.dof_lote_id,
    di.volume_m3 as dof_volume,
    dl.dof_number,
    dl.color_tag as dof_color_tag,
    -- Flattened User Info (Safe lookup)
    au.email as user_email
FROM mod_stock.stock_movements sm
LEFT JOIN mod_stock.catalog_items ci ON sm.product_id = ci.id
LEFT JOIN mod_stock.dof_items di ON sm.dof_carga_id = di.id
LEFT JOIN mod_stock.dof_lotes dl ON di.dof_lote_id = dl.id
LEFT JOIN auth.users au ON sm.user_id = au.id;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_movements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_movements TO service_role;

-- Recreate trigger function to handle insertions into this new view structure
-- Note: logic remains largely the same, just accepting the record type which now has more cols
CREATE OR REPLACE FUNCTION fn_vw_mod_stock_movements_ins()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO mod_stock.stock_movements (
    product_id, 
    user_id, 
    movement_type, 
    quantity, 
    reason, 
    order_reference, 
    created_at, 
    predicted_quantity, 
    realized_quantity, 
    variance, 
    scanned_at, 
    unit_price, 
    total_amount, 
    cost_center, 
    location, 
    hub_company_id, 
    dof_carga_id,
    length,
    width,
    thickness
  ) VALUES (
    NEW.product_id, 
    NEW.user_id, 
    NEW.movement_type, 
    NEW.quantity, 
    NEW.reason, 
    NEW.order_reference, 
    COALESCE(NEW.created_at, now()), 
    NEW.predicted_quantity, 
    NEW.realized_quantity, 
    NEW.variance, 
    NEW.scanned_at, 
    NEW.unit_price, 
    NEW.total_amount, 
    NEW.cost_center, 
    NEW.location, 
    NEW.hub_company_id, 
    NEW.dof_carga_id,
    NEW.length,
    NEW.width,
    NEW.thickness
  ) RETURNING id INTO NEW.id;
  
  -- We cannot return the joined columns (name, sku, etc) easily unless we fetch them back.
  -- But for this specific use case (insert), usually frontend just needs the ID or basic info.
  -- If frontend expects product_name back immediately, it might be null in the returned record unless we query it.
  -- For performance, we return NEW (which has nulls for joined cols) or we could fetch.
  -- Let's just return NEW for now.
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_vw_mod_stock_movements_ins
INSTEAD OF INSERT ON public.vw_mod_stock_movements
FOR EACH ROW EXECUTE FUNCTION fn_vw_mod_stock_movements_ins();

COMMENT ON VIEW public.vw_mod_stock_movements IS 'View exposing mod_stock.stock_movements flattened with product and DOF info.';
