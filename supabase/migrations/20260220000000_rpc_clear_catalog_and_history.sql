-- Migration to create RPC functions for resetting catalog and stock history

-- 1. RPC for clearing only stock history
CREATE OR REPLACE FUNCTION rpc_clear_stock_history(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- This function deletes physical rows, bypassing PostgREST view restrictions
    
    -- Delete from stock_movements
    DELETE FROM mod_stock.stock_movements
    WHERE hub_company_id = p_company_id;
    
    -- Delete dimensional balances
    DELETE FROM mod_stock.product_dimension_balances
    WHERE hub_company_id = p_company_id;
    
    -- Delete from dof_items (loads)
    DELETE FROM mod_stock.dof_items
    WHERE hub_company_id = p_company_id;
    
    -- Delete from dof_lotes
    DELETE FROM mod_stock.dof_lotes
    WHERE hub_company_id = p_company_id;

END;
$$;

-- 2. RPC for clearing entire catalog (which includes history)
CREATE OR REPLACE FUNCTION rpc_clear_catalog(p_company_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- First, clear history so we don't violate foreign keys
    PERFORM rpc_clear_stock_history(p_company_id);
    
    -- Then, delete catalog items
    DELETE FROM mod_stock.catalog_items
    WHERE hub_company_id = p_company_id;

END;
$$;

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION rpc_clear_stock_history(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION rpc_clear_catalog(uuid) TO authenticated;
