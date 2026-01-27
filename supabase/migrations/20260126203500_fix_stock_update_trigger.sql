-- Migration: Fix update_stock_on_movement Trigger
-- Author: Antigravity
-- Date: 2026-01-26
-- Description: Updates the trigger function to reference the correct mod_stock.produtos table instead of the obsolete public.mod_estoque_produto.

CREATE OR REPLACE FUNCTION update_stock_on_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_movement_type TEXT;
BEGIN
  -- FIX: Reference mod_stock.produtos (or the view vw_mod_stock_products which points to it)
  -- Since this is a trigger function, referencing the table directly is usually safer for performance/simplicity
  SELECT COALESCE(stock_quantity, 0) INTO v_current_stock
  FROM mod_stock.produtos
  WHERE id = NEW.product_id;

  -- Usar apenas movement_type (campo correto da tabela)
  v_movement_type := NEW.movement_type;
  
  IF v_movement_type IS NULL THEN
    RAISE EXCEPTION 'Tipo de movimentação não pode ser NULL';
  END IF;

  IF v_movement_type = 'entrada' OR v_movement_type = 'in' THEN
    v_new_stock := v_current_stock + NEW.quantity;
    
  ELSIF v_movement_type = 'saida' OR v_movement_type = 'out' OR v_movement_type = 'qr_code_deduction' THEN
    v_new_stock := v_current_stock - NEW.quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Movimentação de saída resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSIF v_movement_type = 'ajuste' OR v_movement_type = 'adjustment' THEN
    v_new_stock := v_current_stock + NEW.quantity;
    
    IF v_new_stock < 0 THEN
      RAISE WARNING 'Ajuste resultará em estoque negativo: % unidades', v_new_stock;
    END IF;
    
  ELSE
    RAISE EXCEPTION 'Tipo de movimentação inválido: %', v_movement_type;
  END IF;

  -- FIX: Reference mod_stock.produtos
  UPDATE mod_stock.produtos
  SET stock_quantity = v_new_stock
  WHERE id = NEW.product_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
