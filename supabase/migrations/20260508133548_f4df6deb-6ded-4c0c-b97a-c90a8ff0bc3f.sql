-- Executa a conversão para OS V2 (Barão dos Móveis)
SELECT public.generate_production_order_v2_from_quote('dd00a07e-57e0-4e1b-96cc-426c5ab12634');

-- Busca os dados para o relatório final
DO $$
DECLARE
    v_quote_id UUID := 'dd00a07e-57e0-4e1b-96cc-426c5ab12634';
    v_trans_id UUID;
    v_order_id UUID;
    v_delivery_id UUID;
    v_step_count INT;
BEGIN
    -- Transaction
    SELECT id INTO v_trans_id FROM mod_finance.transactions WHERE source_ref = 'quote_id:' || v_quote_id;
    
    -- Production Order
    SELECT id INTO v_order_id FROM mod_production.orders WHERE crm_quote_id = v_quote_id;
    
    -- Steps Count
    SELECT count(*) INTO v_step_count FROM mod_production.order_steps WHERE production_order_id = v_order_id;
    
    -- Delivery (if exists)
    BEGIN
        SELECT id INTO v_delivery_id FROM mod_logistics.deliveries WHERE production_order_id = v_order_id LIMIT 1;
    EXCEPTION WHEN OTHERS THEN
        v_delivery_id := NULL;
    END;

    RAISE NOTICE 'AUDIT_RESULT: quote_id=% | transaction_id=% | production_order_id=% | delivery_id=% | step_count=%', 
        v_quote_id, v_trans_id, v_order_id, v_delivery_id, v_step_count;
END $$;
