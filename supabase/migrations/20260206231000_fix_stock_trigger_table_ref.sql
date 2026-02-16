-- Migration: Fix Stock Trigger Table Reference
-- Description: Corrects the `update_stock_on_movement` function to reference `mod_stock.catalog_items` instead of the non-existent `mod_stock.mod_stock_products`.

BEGIN;

CREATE OR REPLACE FUNCTION update_stock_on_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_current_stock NUMERIC;
  v_new_stock NUMERIC;
  v_movement_type TEXT;
  v_product_id UUID;
  v_quantity NUMERIC;
BEGIN
  -- Handle DELETE vs INSERT/UPDATE
  IF (TG_OP = 'DELETE') THEN
    v_product_id := OLD.product_id;
    v_movement_type := OLD.movement_type;
    v_quantity := OLD.quantity;
    
    -- Reverse logic for DELETE:
    -- If it was 'entrada' (IN), we subtract.
    -- If it was 'saida' (OUT), we add.
    IF v_movement_type = 'entrada' OR v_movement_type = 'in' THEN
       v_movement_type := 'saida'; -- Treat as OUT to reverse
    ELSIF v_movement_type = 'saida' OR v_movement_type = 'out' OR v_movement_type = 'qr_code_deduction' THEN
       v_movement_type := 'entrada'; -- Treat as IN to reverse
    ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' THEN
       -- Adjustment is tricky. Usually adjustments are absolute or relative?
       -- If relative (+/-), we reverse sign.
       -- If current logic treats adjustment as ADD (based on line 37 in old file), then reverse is SUBTRACT.
       v_movement_type := 'saida';
    END IF;
  ELSE
    v_product_id := NEW.product_id;
    v_movement_type := NEW.movement_type;
    v_quantity := NEW.quantity;
  END IF;

  -- fetch current stock from catalog_items
  SELECT COALESCE(stock_quantity, 0) INTO v_current_stock
  FROM mod_stock.catalog_items
  WHERE id = v_product_id;
  
  IF v_movement_type IS NULL THEN
    RAISE EXCEPTION 'Tipo de movimentação não pode ser NULL';
  END IF;

  IF v_movement_type = 'entrada' OR v_movement_type = 'in' THEN
    v_new_stock := v_current_stock + v_quantity;
    
  ELSIF v_movement_type = 'saida' OR v_movement_type = 'out' OR v_movement_type = 'qr_code_deduction' THEN
    v_new_stock := v_current_stock - v_quantity;
    
    -- Optional: Allow negative stock or warn? Kept warning logic.
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Movimentação de saída resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' THEN
    -- Assuming adjustment adds quantity (if positive) or subtracts (if negative in quantity? old logic added).
    v_new_stock := v_current_stock + v_quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Ajuste resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSE
    RAISE EXCEPTION 'Tipo de movimentação inválido: %', v_movement_type;
  END IF;

  -- Update catalog_items
  UPDATE mod_stock.catalog_items
  SET stock_quantity = v_new_stock,
      updated_at = now()
  WHERE id = v_product_id;

  IF (TG_OP = 'DELETE') THEN
    RETURN OLD;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Ensure trigger is attached for DELETE as well
DROP TRIGGER IF EXISTS tr_update_stock_on_movement ON mod_stock.stock_movements;
CREATE TRIGGER tr_update_stock_on_movement
AFTER INSERT OR DELETE ON mod_stock.stock_movements
FOR EACH ROW EXECUTE FUNCTION update_stock_on_movement();

COMMIT;
