CREATE OR REPLACE FUNCTION public.apply_moveis_batch_reclassification()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_finance
AS $$
DECLARE
    v_vendas INTEGER;
    v_juros INTEGER;
    v_tarifas INTEGER;
    v_total INTEGER;
    v_inativas INTEGER;
    v_empresa_errada INTEGER;
    v_target_company_id UUID := 'f7e8d9c0-1234-5678-9abc-def012345678';
    v_updated_count INTEGER;
BEGIN
    -- 1. Validação Rígida (Double Check)
    SELECT COUNT(*) INTO v_vendas FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE hub_company_id = v_target_company_id AND rule_used = 'Receita de Vendas';
    SELECT COUNT(*) INTO v_juros FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE hub_company_id = v_target_company_id AND rule_used = 'Juros e Multas';
    SELECT COUNT(*) INTO v_tarifas FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE hub_company_id = v_target_company_id AND rule_used = 'Tarifas Bancárias';
    SELECT COUNT(*) INTO v_total FROM mod_finance.cash_entries_backup_classificacao_20260509 WHERE hub_company_id = v_target_company_id;

    IF v_total != 45 OR v_vendas != 26 OR v_juros != 10 OR v_tarifas != 9 THEN
        RAISE EXCEPTION 'Validação falhou! Esperado (45,26,10,9), Encontrado (%,%,%,%)', v_total, v_vendas, v_juros, v_tarifas;
    END IF;

    SELECT COUNT(*) INTO v_inativas 
    FROM mod_finance.cash_entries_backup_classificacao_20260509 b 
    JOIN mod_finance.chart_of_accounts ca ON b.suggested_chart_account_id = ca.id 
    WHERE b.hub_company_id = v_target_company_id
      AND (ca.is_active IS NOT TRUE OR (ca.hub_company_id != b.hub_company_id AND ca.is_shared IS NOT TRUE));

    IF v_inativas > 0 THEN 
        RAISE EXCEPTION 'Abortado: Encontradas % categorias inativas ou inválidas.', v_inativas; 
    END IF;

    SELECT COUNT(*) INTO v_empresa_errada 
    FROM mod_finance.cash_entries_backup_classificacao_20260509 
    WHERE hub_company_id != v_target_company_id;

    IF v_empresa_errada > 0 THEN 
        RAISE EXCEPTION 'Abortado: Lote contaminado com registros de outra empresa.'; 
    END IF;

    -- 2. Execução da Atualização
    UPDATE mod_finance.cash_entries ce 
    SET 
        chart_account_id = b.suggested_chart_account_id, 
        updated_at = NOW() 
    FROM mod_finance.cash_entries_backup_classificacao_20260509 b 
    WHERE ce.id = b.id 
      AND ce.hub_company_id = v_target_company_id;

    GET DIAGNOSTICS v_updated_count = ROW_COUNT;

    RETURN jsonb_build_object(
        'success', TRUE,
        'updated_count', v_updated_count,
        'message', 'Os ' || v_updated_count || ' registros foram reclassificados com sucesso.'
    );

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', FALSE,
        'message', SQLERRM
    );
END;
$$;