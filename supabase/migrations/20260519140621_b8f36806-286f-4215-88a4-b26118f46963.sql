CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
    p_order_id uuid,
    p_responsible_name text,
    p_checklist jsonb,
    p_note text
)
RETURNS jsonb
LANGUAGE plpgsql
AS $function$
DECLARE
    v_production_order RECORD;
    v_existing_delivery_id uuid;
    v_customer_address text;
BEGIN
    -- 1. Buscar a OS diretamente
    SELECT * INTO v_production_order
    FROM mod_production.orders
    WHERE id = p_order_id;

    IF v_production_order.id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Ordem de produção não encontrada.'
        );
    END IF;

    -- 2. Trava do Barão dos Móveis
    IF v_production_order.hub_company_id != 'f7e8d9c0-1234-5678-9abc-def012345678' THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Fluxo restrito ao Barão dos Móveis.'
        );
    END IF;

    -- 3. Verificação de pedido comercial vinculado
    IF v_production_order.order_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Pedido comercial não vinculado à OS. Gere/vincule o pedido comercial antes de liberar para logística.'
        );
    END IF;

    -- 4. Verificar entrega existente antes de qualquer novo registro
    SELECT id INTO v_existing_delivery_id
    FROM mod_logistics.deliveries
    WHERE order_id = v_production_order.order_id
    LIMIT 1;

    IF v_existing_delivery_id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', true,
            'delivery_id', v_existing_delivery_id,
            'commercial_order_id', v_production_order.order_id,
            'message', 'Entrega já existente para este pedido comercial.'
        );
    END IF;

    -- 5. Buscar endereço seguro do cliente
    SELECT COALESCE(
        address,
        TRIM(CONCAT_WS(', ', street_name, number, neighborhood, city, state))
    )
    INTO v_customer_address
    FROM mod_crm.customers
    WHERE id = v_production_order.customer_id;

    IF v_customer_address IS NULL OR v_customer_address = '' THEN
        v_customer_address := 'Endereço não informado no cadastro do cliente';
    END IF;

    -- 6. Registrar controle de qualidade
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

    -- 7. Finalizar OS
    UPDATE mod_production.orders
    SET status = 'finalizado',
        updated_at = now()
    WHERE id = p_order_id;

    -- 8. Concluir itens, preservando cancelados
    UPDATE mod_production.order_items
    SET status = 'concluido',
        updated_at = now()
    WHERE production_order_id = p_order_id
      AND status != 'cancelado';

    -- 9. Criar entrega
    INSERT INTO mod_logistics.deliveries (
        hub_company_id,
        hub_unit_id,
        customer_id,
        mod_customer_id,
        order_id,
        delivery_address,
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
        'pending',
        'ID OP: ' || p_order_id::text,
        now(),
        now()
    ) RETURNING id INTO v_existing_delivery_id;

    RETURN jsonb_build_object(
        'success', true,
        'delivery_id', v_existing_delivery_id,
        'commercial_order_id', v_production_order.order_id,
        'message', 'Qualidade aprovada e entrega processada com sucesso'
    );
END;
$function$;