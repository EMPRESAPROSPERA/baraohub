CREATE OR REPLACE FUNCTION public.approve_moveis_quality(p_order_id uuid, p_responsible_name text, p_checklist jsonb, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
AS $function$
DECLARE
    v_production_order RECORD;
    v_existing_delivery_id uuid;
    v_hub_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'; -- Barão das Madeiras
    v_customer_address text;
BEGIN
    -- 1. Buscar dados da OS e validar se existe
    SELECT o.*, c.address as customer_address
    FROM mod_production.orders o
    LEFT JOIN mod_sales.orders so ON o.order_id = so.id
    LEFT JOIN mod_sales.customers c ON so.customer_id = c.id
    WHERE o.id = p_order_id INTO v_production_order;

    IF v_production_order.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Ordem de serviço não encontrada');
    END IF;

    -- 2. Não permitir re-aprovação se já estiver finalizado (Idempotência básica)
    IF v_production_order.status = 'finalizado' THEN
        -- Verificar se já existe entrega para este pedido comercial
        SELECT id INTO v_existing_delivery_id 
        FROM mod_logistics.deliveries 
        WHERE order_id = v_production_order.order_id 
        LIMIT 1;

        RETURN jsonb_build_object(
            'success', true, 
            'message', 'OS já estava finalizada', 
            'delivery_id', v_existing_delivery_id
        );
    END IF;

    -- 3. Definir endereço de entrega
    v_customer_address := COALESCE(v_production_order.customer_address, 'Endereço não informado no cadastro do cliente');

    -- 4. Atualizar OS para finalizado
    UPDATE mod_production.orders 
    SET status = 'finalizado', 
        updated_at = now() 
    WHERE id = p_order_id;

    -- 5. Atualizar Itens (concluir todos exceto cancelados)
    UPDATE mod_production.order_items 
    SET status = 'concluido', 
        updated_at = now() 
    WHERE order_id = p_order_id AND status != 'cancelado';

    -- 6. Registrar Controle de Qualidade
    INSERT INTO public.quality_control (
        order_id, 
        responsible_name, 
        checklist, 
        notes, 
        created_at
    ) VALUES (
        p_order_id, 
        p_responsible_name, 
        p_checklist, 
        p_note, 
        now()
    );

    -- 7. Criar Entrega (Se não for Barão das Madeiras)
    -- O trigger legado tr_create_delivery_on_order_finalized também tentará criar.
    -- Para evitar duplicidade aqui:
    SELECT id INTO v_existing_delivery_id 
    FROM mod_logistics.deliveries 
    WHERE order_id = v_production_order.order_id 
    LIMIT 1;

    IF v_existing_delivery_id IS NOT NULL OR v_production_order.company_id = v_hub_company_id THEN
        RETURN jsonb_build_object(
            'success', true, 
            'delivery_id', v_existing_delivery_id,
            'message', 'Qualidade aprovada. Entrega já existente ou ignorada para Hub.'
        );
    END IF;

    INSERT INTO mod_logistics.deliveries (
        order_id,
        delivery_address,
        status,
        notes,
        created_at,
        updated_at
    ) VALUES (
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
        'message', 'Qualidade aprovada e entrega gerada com sucesso'
    );
END;
$function$;