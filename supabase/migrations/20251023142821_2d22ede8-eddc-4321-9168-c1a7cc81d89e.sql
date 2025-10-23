-- ============================================================================
-- Fix: Set search_path on new functions for security
-- ============================================================================

-- Recriar fn_save_price_snapshot com search_path
CREATE OR REPLACE FUNCTION fn_save_price_snapshot(
  p_price_list uuid,
  p_product uuid,
  p_sell_unit text,
  p_snapshot jsonb
)
RETURNS uuid 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_price numeric;
  v_item_id uuid;
BEGIN
  v_price := COALESCE((p_snapshot->>'price')::numeric, 0);
  
  INSERT INTO price_list_items(
    price_list_id, 
    product_id, 
    sell_unit, 
    suggested_price, 
    calc_snapshot,
    created_at,
    updated_at
  )
  VALUES(
    p_price_list, 
    p_product, 
    p_sell_unit, 
    v_price, 
    p_snapshot,
    now(),
    now()
  )
  ON CONFLICT(price_list_id, product_id) 
  DO UPDATE SET
    suggested_price = EXCLUDED.suggested_price,
    calc_snapshot = EXCLUDED.calc_snapshot,
    sell_unit = EXCLUDED.sell_unit,
    updated_at = now()
  RETURNING id INTO v_item_id;
  
  RETURN v_item_id;
END;
$$;

-- Recriar fn_attach_snapshot_to_quote_item com search_path
CREATE OR REPLACE FUNCTION fn_attach_snapshot_to_quote_item(
  p_quote_item uuid,
  p_snapshot jsonb
)
RETURNS void 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE quote_items 
  SET calc_snapshot = p_snapshot,
      updated_at = now()
  WHERE id = p_quote_item;
END;
$$;

-- Recriar update_updated_at_column com search_path
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;