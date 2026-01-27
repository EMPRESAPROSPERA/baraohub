-- Migration: Make vw_mod_stock_movements Updatable
-- Author: Antigravity
-- Date: 2026-01-26
-- Description: Adds an INSTEAD OF INSERT trigger to the view to handle insertions into the underlying table.

-- 1. Create the trigger function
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
    dof_carga_id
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
    NEW.dof_carga_id
  ) RETURNING id INTO NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Create the trigger
DROP TRIGGER IF EXISTS tr_vw_mod_stock_movements_ins ON public.vw_mod_stock_movements;
CREATE TRIGGER tr_vw_mod_stock_movements_ins
INSTEAD OF INSERT ON public.vw_mod_stock_movements
FOR EACH ROW EXECUTE FUNCTION fn_vw_mod_stock_movements_ins();
