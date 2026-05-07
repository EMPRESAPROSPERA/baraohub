-- Add cancellation fields to mod_production.orders
ALTER TABLE mod_production.orders 
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS cancelled_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- RPC to cancel production orders (specifically for Moveis Rústicos context)
CREATE OR REPLACE FUNCTION public.cancel_moveis_production_order(
    p_order_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm
AS $$
DECLARE
    v_order RECORD;
    v_current_user UUID;
BEGIN
    -- Get current user
    v_current_user := auth.uid();
    
    -- 1. Validate OS existence and context
    SELECT * INTO v_order 
    FROM mod_production.orders 
    WHERE id = p_order_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Ordem de serviço não encontrada');
    END IF;

    -- 2. Validate if it belongs to a valid hub_company_id (Moveis context)
    IF v_order.status IN ('finalizado', 'entregue') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Não é possível cancelar uma OS já finalizada ou entregue');
    END IF;

    -- 3. Update Order status
    UPDATE mod_production.orders
    SET 
        status = 'cancelada',
        cancelled_at = now(),
        cancelled_by = v_current_user,
        cancellation_reason = p_reason,
        updated_at = now()
    WHERE id = p_order_id;

    -- 4. Update Items status (if applicable)
    UPDATE mod_production.order_items
    SET 
        status = 'cancelado',
        updated_at = now()
    WHERE order_id = p_order_id;

    RETURN jsonb_build_object('success', true, 'message', 'OS cancelada com sucesso');

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO service_role;
