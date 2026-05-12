BEGIN;

CREATE TABLE IF NOT EXISTS mod_production.repair_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL,
    event_type TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

DO $$
DECLARE
    v_order_id UUID := '257740df-c92b-4002-964c-b29dae71075a';
    v_quote_id UUID := '66ccb254-5622-4f02-9fd3-8a5ce966053e';
    v_company_id UUID;
    v_customer_id UUID;
    v_new_item_id UUID;
    v_quote_item_count INTEGER;
    v_item_count_before INTEGER;
    v_step_count_before INTEGER;
    v_final_item_count INTEGER;
    v_final_step_count INTEGER;
    v_view_customer TEXT;
    v_view_item TEXT;
    v_view_item_count INTEGER;
    v_os_snapshot JSONB;
    v_item_desc TEXT;
BEGIN
    -- 1. Buscar empresa e cliente oficiais do orçamento
    SELECT hub_company_id, customer_id
    INTO v_company_id, v_customer_id
    FROM mod_crm.mod_crm_quotes
    WHERE id = v_quote_id;

    IF v_company_id IS NULL OR v_customer_id IS NULL THEN
        RAISE EXCEPTION 'Erro: orçamento % não encontrado ou sem cliente.', v_quote_id;
    END IF;

    -- 2. Validar OS na empresa correta
    IF NOT EXISTS (
        SELECT 1
        FROM mod_production.orders
        WHERE id = v_order_id
          AND hub_company_id = v_company_id
    ) THEN
        RAISE EXCEPTION 'Erro: OS % não encontrada ou pertence a outra empresa.', v_order_id;
    END IF;

    -- 3. Validar item do orçamento
    SELECT count(*)
    INTO v_quote_item_count
    FROM mod_crm.mod_crm_quote_items
    WHERE quote_id = v_quote_id;

    IF v_quote_item_count != 1 THEN
        RAISE EXCEPTION 'Erro: orçamento deve possuir exatamente 1 item. Encontrado: %', v_quote_item_count;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM mod_crm.mod_crm_quote_items
        WHERE quote_id = v_quote_id
          AND product_name = 'MESA COLONIAL'
    ) THEN
        RAISE EXCEPTION 'Erro: item MESA COLONIAL não encontrado no orçamento.';
    END IF;

    -- 4. Validar OS vazia
    SELECT count(*)
    INTO v_item_count_before
    FROM mod_production.order_items
    WHERE production_order_id = v_order_id;

    SELECT count(*)
    INTO v_step_count_before
    FROM mod_production.order_steps
    WHERE production_order_id = v_order_id;

    IF v_item_count_before > 0 THEN
        RAISE EXCEPTION 'Erro: OS já possui % itens. Abortando.', v_item_count_before;
    END IF;

    IF v_step_count_before > 0 THEN
        RAISE EXCEPTION 'Erro: OS já possui % etapas. Abortando.', v_step_count_before;
    END IF;

    -- 5. Backup antes do reparo
    SELECT to_jsonb(o.*)
    INTO v_os_snapshot
    FROM mod_production.orders o
    WHERE id = v_order_id;

    INSERT INTO mod_production.repair_audit (order_id, event_type, old_data)
    VALUES (
        v_order_id,
        'REPAIR_START_SNAPSHOT',
        jsonb_build_object(
            'order_snapshot', v_os_snapshot,
            'quote_id', v_quote_id,
            'item_count_before', v_item_count_before,
            'step_count_before', v_step_count_before
        )
    );

    -- 6. Atualizar somente vínculos da OS
    UPDATE mod_production.orders
    SET
        crm_quote_id = v_quote_id,
        customer_id = v_customer_id,
        mod_customer_id = v_customer_id,
        updated_at = now()
    WHERE id = v_order_id;

    -- 7. Descrição operacional oficial
    v_item_desc := 'MESA COLONIAL | Medida: 2 | Acabamento: Não especificado';

    -- 8. Inserir item oficial
    INSERT INTO mod_production.order_items (
        production_order_id,
        hub_company_id,
        product_name,
        description,
        quantity,
        unit_price,
        status
    )
    VALUES (
        v_order_id,
        v_company_id,
        'MESA COLONIAL',
        v_item_desc,
        1,
        NULL,
        'pending'
    )
    RETURNING id INTO v_new_item_id;

    -- 9. Inserir 8 etapas oficiais
    INSERT INTO mod_production.order_steps (
        production_order_id,
        order_item_id,
        hub_company_id,
        step_name,
        step_order,
        is_completed
    )
    VALUES
        (v_order_id, v_new_item_id, v_company_id, 'Conferência do pedido', 1, false),
        (v_order_id, v_new_item_id, v_company_id, 'Corte', 2, false),
        (v_order_id, v_new_item_id, v_company_id, 'Montagem', 3, false),
        (v_order_id, v_new_item_id, v_company_id, 'Lixamento', 4, false),
        (v_order_id, v_new_item_id, v_company_id, 'Acabamento', 5, false),
        (v_order_id, v_new_item_id, v_company_id, 'Pintura/Verniz', 6, false),
        (v_order_id, v_new_item_id, v_company_id, 'Revisão', 7, false),
        (v_order_id, v_new_item_id, v_company_id, 'Qualidade', 8, false);

    -- 10. Validação final nas tabelas base
    SELECT count(*)
    INTO v_final_item_count
    FROM mod_production.order_items
    WHERE production_order_id = v_order_id;

    SELECT count(*)
    INTO v_final_step_count
    FROM mod_production.order_steps
    WHERE production_order_id = v_order_id;

    IF v_final_item_count != 1 THEN
        RAISE EXCEPTION 'Falha crítica: OS possui % itens, esperado 1.', v_final_item_count;
    END IF;

    IF v_final_step_count != 8 THEN
        RAISE EXCEPTION 'Falha crítica: OS possui % etapas, esperado 8.', v_final_step_count;
    END IF;

    -- 11. Validação final pela view
    SELECT customer_name, item_principal, item_count
    INTO v_view_customer, v_view_item, v_view_item_count
    FROM public.vw_mod_production_orders_moveis
    WHERE id = v_order_id;

    IF v_view_customer IS NULL OR v_view_customer = 'Cliente não identificado' THEN
        RAISE EXCEPTION 'Falha na view: cliente inválido (%).', v_view_customer;
    END IF;

    IF v_view_item != 'MESA COLONIAL' THEN
        RAISE EXCEPTION 'Falha na view: item principal divergente (%).', v_view_item;
    END IF;

    IF v_view_item_count != 1 THEN
        RAISE EXCEPTION 'Falha na view: item_count divergente (%).', v_view_item_count;
    END IF;

    -- 12. Auditoria final
    INSERT INTO mod_production.repair_audit (order_id, event_type, new_data)
    VALUES (
        v_order_id,
        'REPAIR_COMPLETED',
        jsonb_build_object(
            'customer_name', v_view_customer,
            'item_principal', v_view_item,
            'item_count', v_view_item_count,
            'steps_count', v_final_step_count,
            'item_id', v_new_item_id
        )
    );

    RAISE NOTICE 'Reparo concluído com sucesso. OS: %, Cliente: %, Item: %, Itens: %, Etapas: %',
        v_order_id, v_view_customer, v_view_item, v_view_item_count, v_final_step_count;
END $$;

COMMIT;