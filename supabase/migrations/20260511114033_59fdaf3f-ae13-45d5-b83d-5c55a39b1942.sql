BEGIN;

-- 1. Garantia da Tabela de Auditoria e Colunas
CREATE TABLE IF NOT EXISTS mod_finance.classification_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id UUID NOT NULL REFERENCES mod_finance.cash_entries(id),
    old_chart_account_id UUID,
    new_chart_account_id UUID NOT NULL,
    user_id UUID NOT NULL
);

ALTER TABLE mod_finance.classification_audit_logs
  ADD COLUMN IF NOT EXISTS hub_company_id UUID,
  ADD COLUMN IF NOT EXISTS metadata JSONB,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual_review',
  ADD COLUMN IF NOT EXISTS changed_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- 2. Configuração de RLS
ALTER TABLE mod_finance.classification_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view audit logs of their companies" 
ON mod_finance.classification_audit_logs;

CREATE POLICY "Users can view audit logs of their companies" ON mod_finance.classification_audit_logs
    FOR SELECT USING (
        hub_company_id IN (
            SELECT company_id FROM core.core_user_companies WHERE user_id = auth.uid()
        )
    );

-- 3. RPC Segura de Reclassificação
CREATE OR REPLACE FUNCTION mod_finance.update_finance_entry_classification(
    p_entry_ids UUID[],
    p_chart_account_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'mod_finance', 'public', 'core'
AS $$
DECLARE
    v_user_id UUID;
    v_coa_record RECORD;
    v_company_id UUID;
    v_distinct_ids UUID[];
    v_input_count INTEGER;
    v_found_count INTEGER;
    v_company_count INTEGER;
    v_old_cats_count INTEGER;
    v_updated_count INTEGER;
BEGIN
    -- [A] Validações de Entrada e Usuário
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN RAISE EXCEPTION 'Não autenticado.'; END IF;

    IF p_entry_ids IS NULL OR array_length(p_entry_ids, 1) = 0 THEN
        RAISE EXCEPTION 'Lista de IDs vazia.';
    END IF;

    -- Remover duplicatas e contar entrada
    SELECT array_agg(DISTINCT x), count(DISTINCT x) INTO v_distinct_ids, v_input_count 
    FROM unnest(p_entry_ids) x;

    -- [B] Validação Multi-empresa e Integridade do Lote
    -- Primeiro, garantir que não há IDs de empresas diferentes no mesmo lote
    SELECT count(DISTINCT hub_company_id) INTO v_company_count
    FROM mod_finance.cash_entries
    WHERE id = ANY(v_distinct_ids);

    IF v_company_count > 1 THEN
        RAISE EXCEPTION 'Não é permitido classificar lançamentos de empresas diferentes no mesmo lote.';
    END IF;

    -- Capturar a empresa única e validar total de registros encontrados
    SELECT hub_company_id, count(*) INTO v_company_id, v_found_count
    FROM mod_finance.cash_entries
    WHERE id = ANY(v_distinct_ids)
    GROUP BY hub_company_id;

    IF v_found_count IS NULL OR v_found_count != v_input_count THEN
        RAISE EXCEPTION 'Um ou mais lançamentos não foram encontrados ou o lote está inconsistente.';
    END IF;

    -- [C] Validação de Acesso Tenant
    IF NOT EXISTS (
        SELECT 1 FROM core.core_user_companies 
        WHERE user_id = v_user_id AND company_id = v_company_id
    ) THEN
        RAISE EXCEPTION 'Acesso negado para a empresa dos lançamentos selecionados.';
    END IF;

    -- [D] Validação da Categoria de Destino
    SELECT id, is_active, hub_company_id, is_shared, name, code INTO v_coa_record
    FROM mod_finance.chart_of_accounts
    WHERE id = p_chart_account_id;

    IF NOT FOUND THEN RAISE EXCEPTION 'Categoria de destino não encontrada.'; END IF;
    IF v_coa_record.is_active IS NOT TRUE THEN RAISE EXCEPTION 'A categoria selecionada está inativa.'; END IF;
    
    -- Bloqueio estrito de categorias LEGADO por nome ou código
    IF v_coa_record.name ILIKE '%LEGADO%' OR v_coa_record.code ILIKE '%-LEG%' THEN
        RAISE EXCEPTION 'Não é permitido mover lançamentos para uma categoria LEGADO.';
    END IF;
    
    -- Validar se a categoria é permitida para esta empresa (própria ou compartilhada)
    IF v_coa_record.is_shared IS NOT TRUE AND v_coa_record.hub_company_id != v_company_id THEN
        RAISE EXCEPTION 'A categoria selecionada não pertence nem é compartilhada com esta empresa.';
    END IF;

    -- [E] Auditoria com Snapshot e Metadados
    SELECT count(DISTINCT chart_account_id) INTO v_old_cats_count 
    FROM mod_finance.cash_entries WHERE id = ANY(v_distinct_ids);

    INSERT INTO mod_finance.classification_audit_logs (
        entry_id, hub_company_id, old_chart_account_id, new_chart_account_id, user_id, metadata, source
    )
    SELECT 
        id, hub_company_id, chart_account_id, p_chart_account_id, v_user_id,
        jsonb_build_object(
            'description', description,
            'amount', amount,
            'type', type,
            'date', date,
            'batch_size', v_input_count
        ),
        'manual_review'
    FROM mod_finance.cash_entries
    WHERE id = ANY(v_distinct_ids);

    -- [F] Atualização Segura (Estrita)
    UPDATE mod_finance.cash_entries
    SET 
        chart_account_id = p_chart_account_id,
        updated_at = now()
    WHERE id = ANY(v_distinct_ids);

    GET DIAGNOSTICS v_updated_count = ROW_COUNT;

    RETURN jsonb_build_object(
        'success', TRUE,
        'updated_count', v_updated_count,
        'company_id', v_company_id,
        'old_categories_count', v_old_cats_count,
        'new_category_id', p_chart_account_id,
        'audit_logs_created', v_updated_count,
        'message', v_updated_count || ' lançamentos reclassificados com sucesso.'
    );

EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'success', FALSE,
        'message', SQLERRM
    );
END;
$$;

-- Permissões Finais
REVOKE ALL ON FUNCTION mod_finance.update_finance_entry_classification FROM public;
GRANT EXECUTE ON FUNCTION mod_finance.update_finance_entry_classification TO authenticated;

COMMIT;