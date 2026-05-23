CREATE OR REPLACE FUNCTION public.complete_moveis_order_step(
    p_step_id uuid,
    p_responsible_name text DEFAULT NULL,
    p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_production', 'mod_crm', 'mod_finance', 'mod_logistics'
AS $$
DECLARE
    v_moveis_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
    v_step mod_production.order_steps%ROWTYPE;
    v_order mod_production.orders%ROWTYPE;
    v_pending_steps_count integer;
    v_pending_items_count integer;
BEGIN
    SELECT *
    INTO v_step
    FROM mod_production.order_steps
    WHERE id = p_step_id
      AND hub_company_id = v_moveis_company_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'step_not_found'
        );
    END IF;

    SELECT *
    INTO v_order
    FROM mod_production.orders
    WHERE id = v_step.production_order_id
      AND hub_company_id = v_moveis_company_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'order_not_found'
        );
    END IF;

    IF v_order.status IN ('cancelada', 'concluida', 'finalizado') THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'order_locked',
            'status', v_order.status
        );
    END IF;

    UPDATE mod_production.order_steps
    SET
        is_completed = true,
        completed_at = COALESCE(completed_at, now()),
        completed_by = COALESCE(completed_by, auth.uid()),
        executor_observation = COALESCE(p_note, executor_observation),
        updated_at = now()
    WHERE id = p_step_id
      AND hub_company_id = v_moveis_company_id;

    SELECT COUNT(*)
    INTO v_pending_steps_count
    FROM mod_production.order_steps
    WHERE order_item_id = v_step.order_item_id
      AND hub_company_id = v_moveis_company_id
      AND COALESCE(is_completed, false) = false;

    IF v_pending_steps_count = 0 THEN
        UPDATE mod_production.order_items
        SET
            status = CASE
                WHEN status = 'cancelado' THEN status
                ELSE 'qualidade'
            END,
            updated_at = now()
        WHERE id = v_step.order_item_id
          AND production_order_id = v_order.id;
    END IF;

    SELECT COUNT(*)
    INTO v_pending_items_count
    FROM mod_production.order_items
    WHERE production_order_id = v_order.id
      AND COALESCE(status, '') NOT IN ('qualidade', 'concluido', 'cancelado');

    IF v_pending_items_count = 0 THEN
        UPDATE mod_production.orders
        SET
            status = CASE
                WHEN status = 'cancelada' THEN status
                ELSE 'quality_check'
            END,
            updated_at = now()
        WHERE id = v_order.id
          AND hub_company_id = v_moveis_company_id
          AND status NOT IN ('cancelada', 'concluida', 'finalizado');
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'step_id', p_step_id,
        'order_item_id', v_step.order_item_id,
        'production_order_id', v_order.id
    );
END;
$$;