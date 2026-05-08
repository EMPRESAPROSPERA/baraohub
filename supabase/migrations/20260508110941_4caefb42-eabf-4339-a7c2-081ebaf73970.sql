-- 1. Ensure Archiving columns exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mod_production' AND table_name = 'orders' AND column_name = 'is_archived') THEN
        ALTER TABLE mod_production.orders ADD COLUMN is_archived BOOLEAN DEFAULT FALSE;
        ALTER TABLE mod_production.orders ADD COLUMN archived_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE mod_production.orders ADD COLUMN archived_by UUID;
    END IF;
END $$;

-- Constants & Helper (Logic encapsulated in functions)
-- Furniture Hub ID: f7e8d9c0-1234-5678-9abc-def012345678

-- RPC 1: Update Step Note
CREATE OR REPLACE FUNCTION public.update_moveis_order_step_note(
    p_step_id UUID,
    p_note TEXT
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_order_id UUID;
    v_hub_id UUID;
BEGIN
    SELECT production_order_id, hub_company_id INTO v_order_id, v_hub_id
    FROM mod_production.order_steps
    WHERE id = p_step_id;

    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado: Hub incorreto');
    END IF;

    UPDATE mod_production.order_steps
    SET executor_observation = p_note,
        updated_at = NOW()
    WHERE id = p_step_id;

    RETURN jsonb_build_object(
        'success', true,
        'production_order_id', v_order_id,
        'step_id', p_step_id,
        'note', p_note
    );
END;
$$ LANGUAGE plpgsql;

-- RPC 2: Complete Step
CREATE OR REPLACE FUNCTION public.complete_moveis_order_step(
    p_step_id UUID,
    p_responsible_name TEXT DEFAULT NULL,
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_order_id UUID;
    v_hub_id UUID;
    v_status TEXT;
    v_archived BOOLEAN;
BEGIN
    SELECT production_order_id, hub_company_id INTO v_order_id, v_hub_id
    FROM mod_production.order_steps
    WHERE id = p_step_id;

    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    SELECT status, is_archived INTO v_status, v_archived FROM mod_production.orders WHERE id = v_order_id;
    IF v_archived OR v_status IN ('cancelada', 'concluida') THEN
        RETURN jsonb_build_object('success', false, 'error', 'OS arquivada, cancelada ou concluída');
    END IF;

    UPDATE mod_production.order_steps
    SET is_completed = true,
        completed_at = NOW(),
        completed_by = auth.uid(),
        executor_observation = COALESCE(p_note, executor_observation),
        updated_at = NOW()
    WHERE id = p_step_id;

    RETURN jsonb_build_object(
        'success', true,
        'production_order_id', v_order_id,
        'status_atual', v_status
    );
END;
$$ LANGUAGE plpgsql;

-- RPC 3: Start Production
CREATE OR REPLACE FUNCTION public.start_moveis_production_order(
    p_order_id UUID,
    p_responsible_name TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
BEGIN
    SELECT hub_company_id INTO v_hub_id FROM mod_production.orders WHERE id = p_order_id;
    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    UPDATE mod_production.orders
    SET status = 'produzindo',
        production_started_at = NOW(),
        updated_at = NOW()
    WHERE id = p_order_id;

    RETURN jsonb_build_object('success', true, 'production_order_id', p_order_id, 'status_atual', 'produzindo');
END;
$$ LANGUAGE plpgsql;

-- RPC 4: Send to Quality
CREATE OR REPLACE FUNCTION public.send_moveis_order_to_quality(
    p_order_id UUID
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
    v_pending_steps INT;
BEGIN
    SELECT hub_company_id INTO v_hub_id FROM mod_production.orders WHERE id = p_order_id;
    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    -- Validate all production steps (assuming step_order < 8 are production)
    SELECT count(*) INTO v_pending_steps
    FROM mod_production.order_steps
    WHERE production_order_id = p_order_id AND step_order < 8 AND is_completed = false;

    IF v_pending_steps > 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Ainda existem etapas produtivas pendentes');
    END IF;

    UPDATE mod_production.orders SET status = 'aguardando_qualidade', updated_at = NOW() WHERE id = p_order_id;
    
    RETURN jsonb_build_object('success', true, 'production_order_id', p_order_id, 'status_atual', 'aguardando_qualidade');
END;
$$ LANGUAGE plpgsql;

-- RPC 5: Approve Quality (Creates Delivery)
CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
    p_order_id UUID,
    p_responsible_name TEXT,
    p_checklist JSONB,
    p_note TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
    v_unit_id UUID;
    v_customer_id UUID;
    v_delivery_id UUID;
    v_order_number TEXT;
BEGIN
    SELECT hub_company_id, hub_unit_id, customer_id, dof_number INTO v_hub_id, v_unit_id, v_customer_id, v_order_number
    FROM mod_production.orders
    WHERE id = p_order_id;

    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    -- Record QC
    INSERT INTO mod_production.quality_control (
        production_order_id, hub_company_id, status, inspection_notes, checklist_data, inspected_at
    ) VALUES (
        p_order_id, v_hub_id, 'approve', p_note, p_checklist, NOW()
    );

    -- Update Status to 'qualidade_aprovada' (or 'liberado_logistica')
    UPDATE mod_production.orders SET status = 'liberado_logistica', updated_at = NOW() WHERE id = p_order_id;

    -- Explicit Delivery Creation
    INSERT INTO mod_logistics.deliveries (
        hub_company_id, hub_unit_id, customer_id, production_order_id, status, created_at, updated_at
    ) VALUES (
        v_hub_id, v_unit_id, v_customer_id, p_order_id, 'pendente', NOW(), NOW()
    ) RETURNING id INTO v_delivery_id;

    RETURN jsonb_build_object(
        'success', true, 
        'production_order_id', p_order_id, 
        'status_atual', 'liberado_logistica',
        'delivery_id', v_delivery_id
    );
END;
$$ LANGUAGE plpgsql;

-- RPC 6: Reject Quality
CREATE OR REPLACE FUNCTION public.reject_moveis_quality(
    p_order_id UUID,
    p_responsible_name TEXT,
    p_reason TEXT
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
BEGIN
    SELECT hub_company_id INTO v_hub_id FROM mod_production.orders WHERE id = p_order_id;
    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    IF p_reason IS NULL OR p_reason = '' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Motivo da reprovação é obrigatório');
    END IF;

    -- Record QC rejection
    INSERT INTO mod_production.quality_control (
        production_order_id, hub_company_id, status, inspection_notes, issues_found, inspected_at
    ) VALUES (
        p_order_id, v_hub_id, 'revision', p_reason, p_reason, NOW()
    );

    -- Return to producing status and reset quality steps
    UPDATE mod_production.orders SET status = 'produzindo', updated_at = NOW() WHERE id = p_order_id;
    UPDATE mod_production.order_steps 
    SET is_completed = false, completed_at = NULL 
    WHERE production_order_id = p_order_id AND step_order = 8;

    RETURN jsonb_build_object('success', true, 'production_order_id', p_order_id, 'status_atual', 'produzindo');
END;
$$ LANGUAGE plpgsql;

-- RPC 7: Finance from Quote (Manual/Auto call)
CREATE OR REPLACE FUNCTION public.create_moveis_finance_from_quote(
    p_quote_id UUID
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_quote RECORD;
    v_transaction_id UUID;
BEGIN
    SELECT * INTO v_quote FROM mod_crm.mod_crm_quotes WHERE id = p_quote_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Orçamento não encontrado');
    END IF;

    IF v_quote.hub_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    -- Idempotency check
    SELECT id INTO v_transaction_id FROM mod_finance.transactions WHERE source_ref = 'quote_id:' || p_quote_id;
    IF v_transaction_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id, 'message', 'Lançamento já existente');
    END IF;

    INSERT INTO mod_finance.transactions (
        hub_company_id, hub_unit_id, date, type, amount, source_ref, description, customer_supplier_id, status, created_at, updated_at
    ) VALUES (
        v_quote.hub_company_id, v_quote.hub_unit_id, CURRENT_DATE, 'receita', v_quote.amount_net, 
        'quote_id:' || p_quote_id, 'Venda - Orçamento #' || v_quote.quote_number, v_quote.customer_id, 'pendente', NOW(), NOW()
    ) RETURNING id INTO v_transaction_id;

    RETURN jsonb_build_object('success', true, 'transaction_id', v_transaction_id);
END;
$$ LANGUAGE plpgsql;

-- RPC 8: Cancel OS
CREATE OR REPLACE FUNCTION public.cancel_moveis_production_order(
    p_order_id UUID,
    p_reason TEXT
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
    v_status TEXT;
BEGIN
    SELECT hub_company_id, status INTO v_hub_id, v_status FROM mod_production.orders WHERE id = p_order_id;
    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    IF v_status = 'concluida' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Não é possível cancelar uma OS já concluída');
    END IF;

    IF p_reason IS NULL OR p_reason = '' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Motivo do cancelamento é obrigatório');
    END IF;

    UPDATE mod_production.orders
    SET status = 'cancelada',
        cancelled_at = NOW(),
        cancelled_by = auth.uid(),
        cancellation_reason = p_reason,
        updated_at = NOW()
    WHERE id = p_order_id;

    RETURN jsonb_build_object('success', true, 'production_order_id', p_order_id, 'status_atual', 'cancelada');
END;
$$ LANGUAGE plpgsql;

-- RPC 9: Archive OS
CREATE OR REPLACE FUNCTION public.archive_moveis_production_order(
    p_order_id UUID
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public, mod_production, mod_crm, mod_finance, mod_logistics
AS $$
DECLARE
    v_hub_id UUID;
    v_status TEXT;
BEGIN
    SELECT hub_company_id, status INTO v_hub_id, v_status FROM mod_production.orders WHERE id = p_order_id;
    IF v_hub_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Acesso negado');
    END IF;

    IF v_status != 'cancelada' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Apenas OS canceladas podem ser arquivadas');
    END IF;

    UPDATE mod_production.orders
    SET is_archived = true,
        archived_at = NOW(),
        archived_by = auth.uid(),
        updated_at = NOW()
    WHERE id = p_order_id;

    RETURN jsonb_build_object('success', true, 'production_order_id', p_order_id, 'is_archived', true);
END;
$$ LANGUAGE plpgsql;

-- Permissions
GRANT EXECUTE ON FUNCTION public.update_moveis_order_step_note(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_moveis_order_step(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_moveis_production_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_moveis_order_to_quality(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_moveis_quality(UUID, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_moveis_quality(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_moveis_finance_from_quote(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_moveis_production_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.archive_moveis_production_order(UUID) TO authenticated;
