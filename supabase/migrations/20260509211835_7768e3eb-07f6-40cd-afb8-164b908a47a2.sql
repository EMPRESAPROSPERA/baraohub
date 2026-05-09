CREATE OR REPLACE FUNCTION public.simulate_moveis_batch_reclassification()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, mod_finance
AS $$
DECLARE
    v_total_registros INTEGER;
    v_vendas_count INTEGER;
    v_juros_count INTEGER;
    v_tarifas_count INTEGER;
    v_total_valor NUMERIC;
    v_categorias_inativas INTEGER;
    v_registros_outra_empresa INTEGER;
    v_is_valid BOOLEAN := TRUE;
    v_error_messages TEXT[] := ARRAY[]::TEXT[];
    v_target_company_id UUID := 'f7e8d9c0-1234-5678-9abc-def012345678';
    v_result JSONB;
BEGIN
    -- 1. Contagem Total no Backup para a Empresa Alvo
    SELECT COUNT(*), COALESCE(SUM(amount), 0)
    INTO v_total_registros, v_total_valor
    FROM mod_finance.cash_entries_backup_classificacao_20260509
    WHERE hub_company_id = v_target_company_id;

    -- 2. Contagem por Regra
    SELECT COUNT(*) INTO v_vendas_count FROM mod_finance.cash_entries_backup_classificacao_20260509 
    WHERE hub_company_id = v_target_company_id AND rule_used = 'Receita de Vendas';
    
    SELECT COUNT(*) INTO v_juros_count FROM mod_finance.cash_entries_backup_classificacao_20260509 
    WHERE hub_company_id = v_target_company_id AND rule_used = 'Juros e Multas';
    
    SELECT COUNT(*) INTO v_tarifas_count FROM mod_finance.cash_entries_backup_classificacao_20260509 
    WHERE hub_company_id = v_target_company_id AND rule_used = 'Tarifas Bancárias';

    -- 3. Verificação de Categorias Inativas ou de Outra Empresa
    SELECT COUNT(*) INTO v_categorias_inativas
    FROM mod_finance.cash_entries_backup_classificacao_20260509 b
    JOIN mod_finance.chart_of_accounts ca ON b.suggested_chart_account_id = ca.id
    WHERE b.hub_company_id = v_target_company_id
      AND (ca.is_active IS NOT TRUE OR (ca.hub_company_id != b.hub_company_id AND ca.is_shared IS NOT TRUE));

    -- 4. Verificação de Vazamento (Registros de Outra Empresa no Backup)
    SELECT COUNT(*) INTO v_registros_outra_empresa
    FROM mod_finance.cash_entries_backup_classificacao_20260509
    WHERE hub_company_id != v_target_company_id;

    -- 5. Validação dos Critérios Rígidos
    IF v_total_registros != 45 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Total de registros (' || v_total_registros || ') deve ser exatamente 45.');
    END IF;

    IF v_vendas_count != 26 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Receita de Vendas (' || v_vendas_count || ') deve ser 26.');
    END IF;

    IF v_juros_count != 10 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Juros e Multas (' || v_juros_count || ') deve ser 10.');
    END IF;

    IF v_tarifas_count != 9 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Tarifas Bancárias (' || v_tarifas_count || ') deve ser 9.');
    END IF;

    IF v_categorias_inativas > 0 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Existem ' || v_categorias_inativas || ' categorias inativas ou inválidas.');
    END IF;

    IF v_registros_outra_empresa > 0 THEN
        v_is_valid := FALSE;
        v_error_messages := array_append(v_error_messages, 'Lote contaminado: ' || v_registros_outra_empresa || ' registros de outra empresa encontrados no backup.');
    END IF;

    -- 6. Montagem do Resultado
    v_result := jsonb_build_object(
        'total_registros', v_total_registros,
        'vendas_count', v_vendas_count,
        'juros_count', v_juros_count,
        'tarifas_count', v_tarifas_count,
        'total_valor', v_total_valor,
        'categorias_inativas', v_categorias_inativas,
        'registros_outra_empresa', v_registros_outra_empresa,
        'is_valid', v_is_valid,
        'error_messages', v_error_messages
    );

    RETURN v_result;
END;
$$;