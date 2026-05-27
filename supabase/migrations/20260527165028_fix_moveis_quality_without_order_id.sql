CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
    p_order_id uuid,
    p_responsible_name text,
    p_checklist jsonb,
    p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'mod_production', 'mod_crm', 'mod_logistics'
AS $function$
DECLARE
    v_moveis_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'::uuid;
    v_production_order RECORD;
    v_existing_delivery_id uuid;
    v_customer_address text;
    v_customer_phone text;
    v_note_marker text;
    v_order_ref text;
BEGIN
    v_note_marker := 'ID OP: ' || p_order_id::text;
    v_order_ref := p_order_id::text;

    SELECT *
    INTO v_production_order
    FROM mod_production.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Ordem de producao nao encontrada.',
            'message', 'Ordem de producao nao encontrada.',
            'delivery_id', NULL
        );
    END IF;

    IF v_production_order.hub_company_id IS DISTINCT FROM v_moveis_company_id THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Fluxo restrito ao Barao dos Moveis.',
            'message', 'Fluxo restrito ao Barao dos Moveis.',
            'delivery_id', NULL
        );
    END IF;

    SELECT id
    INTO v_existing_delivery_id
    FROM mod_logistics.deliveries
    WHERE hub_company_id = v_moveis_company_id
      AND (
        (v_production_order.order_id IS NOT NULL AND order_id = v_production_order.order_id)
        OR POSITION(v_note_marker IN COALESCE(notes, '')) > 0
        OR POSITION(v_order_ref IN COALESCE(notes, '')) > 0
      )
    ORDER BY created_at ASC NULLS LAST
    LIMIT 1;

    SELECT
        COALESCE(
            NULLIF(address, ''),
            NULLIF(TRIM(CONCAT_WS(', ', street_name, number, neighborhood, city, state)), '')
        ),
        COALESCE(NULLIF(phone, ''), '')
    INTO v_customer_address, v_customer_phone
    FROM mod_crm.customers
    WHERE id = COALESCE(v_production_order.mod_customer_id, v_production_order.customer_id);

    v_customer_address := COALESCE(v_customer_address, 'Endereco nao informado no cadastro do cliente');
    v_customer_phone := COALESCE(v_customer_phone, '');

    IF NOT EXISTS (
        SELECT 1
        FROM mod_production.quality_control
        WHERE production_order_id = p_order_id
          AND hub_company_id = v_moveis_company_id
          AND status = 'approve'
    ) THEN
        INSERT INTO mod_production.quality_control (
            production_order_id,
            hub_company_id,
            status,
            inspection_notes,
            checklist_data,
            inspected_at
        ) VALUES (
            p_order_id,
            v_production_order.hub_company_id,
            'approve',
            p_note,
            COALESCE(p_checklist, '{}'::jsonb) || jsonb_build_object('responsible_name', p_responsible_name),
            now()
        );
    END IF;

    UPDATE mod_production.orders
    SET status = 'finalizado',
        updated_at = now()
    WHERE id = p_order_id
      AND hub_company_id = v_moveis_company_id;

    UPDATE mod_production.order_items
    SET status = 'concluido',
        updated_at = now()
    WHERE production_order_id = p_order_id
      AND hub_company_id = v_moveis_company_id
      AND status != 'cancelado';

    IF v_existing_delivery_id IS NULL THEN
        SELECT id
        INTO v_existing_delivery_id
        FROM mod_logistics.deliveries
        WHERE hub_company_id = v_moveis_company_id
          AND (
            (v_production_order.order_id IS NOT NULL AND order_id = v_production_order.order_id)
            OR POSITION(v_note_marker IN COALESCE(notes, '')) > 0
            OR POSITION(v_order_ref IN COALESCE(notes, '')) > 0
          )
        ORDER BY created_at ASC NULLS LAST
        LIMIT 1;
    END IF;

    IF v_existing_delivery_id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', true,
            'error', NULL,
            'message', 'Qualidade aprovada. Entrega ja existente para esta OS.',
            'delivery_id', v_existing_delivery_id,
            'commercial_order_id', v_production_order.order_id
        );
    END IF;

    INSERT INTO mod_logistics.deliveries (
        hub_company_id,
        hub_unit_id,
        customer_id,
        mod_customer_id,
        order_id,
        delivery_address,
        customer_phone,
        payment_terms,
        status,
        notes,
        created_at,
        updated_at
    ) VALUES (
        v_production_order.hub_company_id,
        v_production_order.hub_unit_id,
        v_production_order.customer_id,
        v_production_order.mod_customer_id,
        v_production_order.order_id,
        v_customer_address,
        v_customer_phone,
        v_production_order.payment_terms,
        'pending',
        v_note_marker,
        now(),
        now()
    ) RETURNING id INTO v_existing_delivery_id;

    RETURN jsonb_build_object(
        'success', true,
        'error', NULL,
        'message', 'Qualidade aprovada e entrega processada com sucesso.',
        'delivery_id', v_existing_delivery_id,
        'commercial_order_id', v_production_order.order_id
    );
END;
$function$;
