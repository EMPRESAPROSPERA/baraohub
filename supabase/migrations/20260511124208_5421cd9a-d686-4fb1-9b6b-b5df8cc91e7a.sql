BEGIN;

-- 1. Configurar contexto JWT do usuário (Barão dos Móveis)
SELECT set_config('request.jwt.claim.sub', '9b805071-1a73-4f3e-82de-4cd1f2537e3f', true);

-- 2. Criar tabela temporária
CREATE TEMP TABLE test_results (
    test_name TEXT,
    expected_success BOOLEAN,
    actual_result JSONB,
    status TEXT
);

-- 3. Execução dos Cenários
INSERT INTO test_results (test_name, expected_success, actual_result)
SELECT 'Individual', true, mod_finance.update_finance_entry_classification(ARRAY['b3447589-6aab-4e64-9695-1b19f78995dd']::uuid[], '19c4fc67-c90a-41bd-8785-f87e3587b325'::uuid);

INSERT INTO test_results (test_name, expected_success, actual_result)
SELECT 'Lote (3 itens)', true, mod_finance.update_finance_entry_classification(ARRAY['943488b5-ae5d-40ba-862c-a58961c4e118','7f351095-d050-45b5-961d-f5de08f81006','d59c887d-249d-4a89-83bc-923e77e283e0']::uuid[], '128ec1a9-9da2-4453-a545-3e2679dbfc23'::uuid);

INSERT INTO test_results (test_name, expected_success, actual_result)
SELECT 'Bloqueio LEGADO', false, mod_finance.update_finance_entry_classification(ARRAY['b3447589-6aab-4e64-9695-1b19f78995dd']::uuid[], '0e4efee2-19bd-4015-95a3-1f626a246606'::uuid);

INSERT INTO test_results (test_name, expected_success, actual_result)
SELECT 'Bloqueio Multiempresa', false, mod_finance.update_finance_entry_classification(ARRAY['6aac3588-41b2-4f8f-a62a-daf05d725dd0']::uuid[], '19c4fc67-c90a-41bd-8785-f87e3587b325'::uuid);

-- 4. Atualizar status
UPDATE test_results SET status = CASE WHEN (actual_result->>'success')::boolean = expected_success THEN 'APROVADO' ELSE 'FALHA' END;

-- 5. Resultado Consolidado (Incluindo logs)
SELECT 
    t.test_name as "Teste",
    t.expected_success as "Esperado",
    (t.actual_result->>'success')::boolean as "Obtido",
    t.actual_result->>'message' as "Mensagem",
    t.status as "Status",
    (SELECT count(*) FROM mod_finance.classification_audit_logs l WHERE l.entry_id IN ('b3447589-6aab-4e64-9695-1b19f78995dd','943488b5-ae5d-40ba-862c-a58961c4e118','7f351095-d050-45b5-961d-f5de08f81006','d59c887d-249d-4a89-83bc-923e77e283e0') AND l.source = 'manual_review') as "Total Logs"
FROM test_results t;

ROLLBACK;