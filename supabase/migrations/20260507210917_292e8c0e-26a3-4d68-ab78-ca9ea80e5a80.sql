DO $$
DECLARE
    v_hub_company_id uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
    v_customer_id uuid := '08d3b5b9-9629-45d8-a07a-f10d36ef1ee0';
    v_product_id uuid := 'e4c7f420-2e63-4b2d-bb50-bf77747b33ab';
    v_quote_id uuid := gen_random_uuid();
    v_quote_number text := 'ORC-VAL-REAL-' || to_char(now(), 'YYYYMMDDHH24MI');
    v_production_order_id uuid;
BEGIN
    -- 1. Criar orçamento novo
    INSERT INTO mod_crm.mod_crm_quotes (
        id, hub_company_id, customer_id, quote_number, status, 
        amount_total, created_at, updated_at
    ) VALUES (v_quote_id, v_hub_company_id, v_customer_id, v_quote_number, 'approved', 150.00, now(), now());

    -- 2. Adicionar item (Removido hub_company_id que não existe nesta tabela)
    INSERT INTO mod_crm.mod_crm_quote_items (
        quote_id, product_id, product_name, product_sku, 
        quantity, unit_price, description, created_at
    ) VALUES (v_quote_id, v_product_id, 'BANQUINHO INDUSTRIAL VALIDAÇÃO REAL', 'BANQ-VAL-01', 1, 150.00, '{"furniture_finish": "Pátina Real", "measurement": "40x40x45"}', now());

    -- 3. EXECUTAR CONVERSÃO
    SELECT public.generate_production_order_v2_from_quote(v_quote_id) INTO v_production_order_id;

    -- 4. LOG DE RESULTADOS
    RAISE NOTICE 'RESULTADO_TESTE: QUOTE_ID: %', v_quote_id;
    RAISE NOTICE 'RESULTADO_TESTE: QUOTE_NUMBER: %', v_quote_number;
    RAISE NOTICE 'RESULTADO_TESTE: OS_ID: %', v_production_order_id;

END $$;
