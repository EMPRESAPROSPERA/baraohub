-- Drop duplicate trigger that causes double counting on inventory adjustments
DROP TRIGGER IF EXISTS update_stock_on_movement ON mod_stock.stock_movements;
