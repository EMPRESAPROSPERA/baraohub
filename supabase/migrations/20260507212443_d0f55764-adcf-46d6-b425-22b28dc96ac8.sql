-- Audit and update the RPC to ensure it's robust
CREATE OR REPLACE FUNCTION public.cancel_moveis_production_order(
    p_order_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order RECORD;
    v_current_user UUID;
BEGIN
    -- Get current user from auth.uid()
    v_current_user := auth.uid();
    
    -- 1. Validate OS existence
    -- Using explicit schema reference for safety
    SELECT * INTO v_order 
    FROM mod_production.orders 
    WHERE id = p_order_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Ordem de serviço não encontrada (ID: ' || p_order_id || ')');
    END IF;

    -- 2. Validate status
    IF v_order.status IN ('finalizado', 'entregue') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Não é possível cancelar uma OS com status: ' || v_order.status);
    END IF;

    -- 3. Update Order
    UPDATE mod_production.orders
    SET 
        status = 'cancelada',
        cancelled_at = now(),
        cancelled_by = v_current_user,
        cancellation_reason = p_reason,
        updated_at = now()
    WHERE id = p_order_id;

    -- 4. Update related items
    UPDATE mod_production.order_items
    SET 
        status = 'cancelado',
        updated_at = now()
    WHERE order_id = p_order_id;

    RETURN jsonb_build_object('success', true, 'message', 'OS ' || p_order_id || ' cancelada com sucesso');

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', 'Erro interno: ' || SQLERRM);
END;
$$;

-- Ensure permissions are correct
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO anon;
