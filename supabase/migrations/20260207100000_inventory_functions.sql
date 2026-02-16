-- Migration: Inventory Management Functions
-- Description: Adds RPC function to handle inventory adjustments (Cycle Count).
--              Supports both simple products and dimensional products (Wood).

BEGIN;

-- 1. Create Helper to Get Stock for Dimensions
CREATE OR REPLACE FUNCTION public.get_dimensional_balance(
    p_product_id UUID,
    p_length NUMERIC,
    p_width NUMERIC,
    p_thickness NUMERIC
) RETURNS NUMERIC AS $$
DECLARE
    v_qty NUMERIC;
BEGIN
    SELECT quantity INTO v_qty
    FROM mod_stock.product_dimension_balances
    WHERE product_id = p_product_id
      AND length = p_length
      AND width = p_width
      AND thickness = p_thickness;
      
    RETURN COALESCE(v_qty, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Main Inventory Adjustment Function
CREATE OR REPLACE FUNCTION public.fn_perform_inventory_adjustment(
    p_product_id UUID,
    p_new_quantity NUMERIC,
    p_dimensions JSONB DEFAULT NULL, -- { length: 0, width: 0, thickness: 0 }
    p_reason TEXT DEFAULT 'Inventário',
    p_user_id UUID DEFAULT auth.uid(),
    p_hub_company_id UUID DEFAULT NULL
) RETURNS JSONB AS $$
DECLARE
    v_current_stock NUMERIC;
    v_delta NUMERIC;
    v_movement_id UUID;
    v_length NUMERIC;
    v_width NUMERIC;
    v_thickness NUMERIC;
    v_hub_company_id UUID;
BEGIN
    -- Resolve Company ID if not provided (fallback to product's company)
    IF p_hub_company_id IS NOT NULL THEN
        v_hub_company_id := p_hub_company_id;
    ELSE
        SELECT hub_company_id INTO v_hub_company_id FROM mod_stock.catalog_items WHERE id = p_product_id;
    END IF;

    -- Parse Dimensions if provided
    IF p_dimensions IS NOT NULL THEN
        v_length := (p_dimensions->>'length')::NUMERIC;
        v_width := (p_dimensions->>'width')::NUMERIC;
        v_thickness := (p_dimensions->>'thickness')::NUMERIC;
        
        -- Get current stock for these specific dimensions
        SELECT quantity INTO v_current_stock
        FROM mod_stock.product_dimension_balances
        WHERE product_id = p_product_id
          AND length = v_length
          AND width = v_width
          AND thickness = v_thickness;
          
        v_current_stock := COALESCE(v_current_stock, 0);
        
        -- Calculate Delta
        v_delta := p_new_quantity - v_current_stock;
        
        -- If no change, return early
        IF v_delta = 0 THEN
            RETURN jsonb_build_object('success', true, 'message', 'No change in stock quantity.');
        END IF;

        -- Insert Movement (Trigger will update main stock, we must update dimension stock manually)
        INSERT INTO mod_stock.stock_movements (
            product_id,
            movement_type,
            quantity,
            reason,
            length,
            width,
            thickness,
            created_by,
            hub_company_id
        ) VALUES (
            p_product_id,
            'ajuste',
            v_delta,
            p_reason,
            v_length,
            v_width,
            v_thickness,
            p_user_id,
            v_hub_company_id
        ) RETURNING id INTO v_movement_id;

        -- Upsert Dimension Balance
        INSERT INTO mod_stock.product_dimension_balances (
            product_id, length, width, thickness, quantity
        ) VALUES (
            p_product_id, v_length, v_width, v_thickness, p_new_quantity
        )
        ON CONFLICT (product_id, length, width, thickness)
        DO UPDATE SET quantity = EXCLUDED.quantity;

    ELSE
        -- Simple Product Case
        SELECT stock_quantity INTO v_current_stock
        FROM mod_stock.catalog_items
        WHERE id = p_product_id;
        
        v_current_stock := COALESCE(v_current_stock, 0);
        v_delta := p_new_quantity - v_current_stock;

        IF v_delta = 0 THEN
            RETURN jsonb_build_object('success', true, 'message', 'No change in stock quantity.');
        END IF;

        -- Insert Movement (Trigger 'update_stock_on_movement' will update mod_stock.catalog_items)
        INSERT INTO mod_stock.stock_movements (
            product_id,
            movement_type,
            quantity,
            reason,
            created_by,
            hub_company_id
        ) VALUES (
            p_product_id,
            'ajuste',
            v_delta,
            p_reason,
            p_user_id,
            v_hub_company_id
        ) RETURNING id INTO v_movement_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true, 
        'movement_id', v_movement_id, 
        'delta', v_delta,
        'new_quantity', p_new_quantity
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grants
GRANT EXECUTE ON FUNCTION public.fn_perform_inventory_adjustment TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_dimensional_balance TO authenticated;

COMMIT;
