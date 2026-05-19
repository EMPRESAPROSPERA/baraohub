-- 1. Remover função antiga para evitar conflito de assinatura (parâmetros default)
DROP FUNCTION IF EXISTS public.approve_moveis_quality(uuid,text,jsonb,text);

-- 2. Bloco para criar pedido comercial e vincular na OS
DO $$
DECLARE
    v_commercial_order_id uuid;
    v_order_id uuid := 'f53003a4-cc02-459f-8e42-acd36adbbd29';
    v_quote_id uuid := 'a63b3fa8-6d8e-4a72-9a07-58f8787c2f34';
    v_customer_id uuid := '0de531f2-d986-47ba-98f5-526e1bf165b5';
    v_user_id uuid := '9b805071-1a73-4f3e-82de-4cd1f2537e3f';
    v_hub_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
    v_quote_number text := 'ORC-2026-MPBGMM8P';
BEGIN
    -- Verificar se já existe pedido comercial vinculado a esta OP
    SELECT id INTO v_commercial_order_id 
    FROM mod_crm.mod_crm_orders 
    WHERE notes ILIKE '%ID OP: ' || v_order_id::text || '%'
       OR notes ILIKE '%Ref Orçamento: ' || v_quote_id::text || '%';

    IF v_commercial_order_id IS NULL THEN
        -- Criar pedido comercial (status 'pendente')
        INSERT INTO mod_crm.mod_crm_orders (
            user_id,
            customer_name,
            customer_email,
            customer_phone,
            customer_address,
            total_amount,
            status,
            hub_company_id,
            hub_unit_id,
            notes,
            created_at,
            updated_at
        ) VALUES (
            v_user_id,
            'bruno berna neto',
            'baraoberna@gmail.com',
            '15997283816',
            'Rua nicolau lopes, 139 - pq bela vista, votorantim',
            630.00,
            'pendente',
            v_hub_company_id,
            NULL,
            'ID OP: ' || v_order_id::text || ' | Ref Orçamento: ' || v_quote_id::text || ' | Número: ' || v_quote_number,
            now(),
            now()
        ) RETURNING id INTO v_commercial_order_id;
    END IF;

    -- Vincular na OS
    UPDATE mod_production.orders 
    SET order_id = v_commercial_order_id 
    WHERE id = v_order_id;
END $$;

-- 3. Recriar a função de aprovação de qualidade com as correções
CREATE OR REPLACE FUNCTION public.approve_moveis_quality(
    p_order_id uuid,
    p_responsible_name text,
    p_checklist jsonb,
    p_note text
)
RETURNS jsonb AS $$
DECLARE
    v_production_order RECORD;
    v_existing_delivery_id uuid;
    v_hub_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678'; -- Barão dos Móveis
BEGIN
    -- A. Busca a Ordem de Produção
    SELECT * INTO v_production_order FROM mod_production.orders WHERE id = p_order_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Ordem de produção não encontrada');
    END IF;

    -- B. Trava de Empresa (SOMENTE Barão dos Móveis)
    IF v_production_order.hub_company_id != v_hub_company_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Fluxo restrito ao Barão dos Móveis.');
    END IF;

    -- C. Verificar vínculo de pedido comercial
    IF v_production_order.order_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Pedido comercial não vinculado à OS. Gere/vincule o pedido comercial antes de liberar para logística.');
    END IF;

    -- D. Verifica se já existe entrega para este pedido comercial
    SELECT id INTO v_existing_delivery_id FROM mod_logistics.deliveries WHERE order_id = v_production_order.order_id LIMIT 1;

    IF v_existing_delivery_id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', true, 
            'delivery_id', v_existing_delivery_id,
            'message', 'Entrega já existente para este pedido comercial.'
        );
    END IF;

    -- E. Registra o Controle de Qualidade (Usando campos: production_order_id, hub_company_id, status, inspection_notes, checklist_data, inspected_at)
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

    -- F. Atualiza Status da OS e Itens (Usando production_order_id para itens)
    UPDATE mod_production.orders SET status = 'finalizado', updated_at = now() WHERE id = p_order_id;
    UPDATE mod_production.order_items SET status = 'concluido', updated_at = now() WHERE production_order_id = p_order_id AND status != 'cancelado';

    -- G. Cria a Entrega (order_id apontando para mod_crm.mod_crm_orders.id e status 'pending')
    INSERT INTO mod_logistics.deliveries (
        hub_company_id,
        hub_unit_id,
        customer_id,
        mod_customer_id,
        order_id,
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
$$ LANGUAGE plpgsql;
