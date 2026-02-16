-- Recreate vw_mod_stock_movements to fix 400 Bad Request error
-- Drop first to avoid "cannot drop columns" error if schema changed significantly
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
    sm.thickness
FROM mod_stock.stock_movements sm;

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_movements TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vw_mod_stock_movements TO service_role;

-- Re-apply the trigger (function already exists, just trigger needs recreation)
DROP TRIGGER IF EXISTS tr_vw_mod_stock_movements_ins ON public.vw_mod_stock_movements;
CREATE TRIGGER tr_vw_mod_stock_movements_ins
INSTEAD OF INSERT ON public.vw_mod_stock_movements
FOR EACH ROW EXECUTE FUNCTION fn_vw_mod_stock_movements_ins();

COMMENT ON VIEW public.vw_mod_stock_movements IS 'View exposing mod_stock.stock_movements to the frontend.';
