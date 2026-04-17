-- Vincular parent_id na hierarquia do plano de contas (Barão dos Móveis)
-- Estrutura: nível 1 (X) → nível 2 (X.Y) → nível 3 (X.Y.ZZ)
-- Idempotente: usa subqueries por code+hub_company_id

DO $$
DECLARE
  v_company uuid := 'f7e8d9c0-1234-5678-9abc-def012345678';
BEGIN
  -- Nível 2: parent é o nível 1 (split_part code by '.')
  UPDATE mod_finance.chart_of_accounts c2
  SET parent_id = c1.id, updated_at = now()
  FROM mod_finance.chart_of_accounts c1
  WHERE c2.hub_company_id = v_company
    AND c1.hub_company_id = v_company
    AND c2.code ~ '^[0-9]+\.[0-9]+$'
    AND c1.code = split_part(c2.code, '.', 1)
    AND (c2.parent_id IS DISTINCT FROM c1.id);

  -- Nível 3: parent é o nível 2 (X.Y)
  UPDATE mod_finance.chart_of_accounts c3
  SET parent_id = c2.id, updated_at = now()
  FROM mod_finance.chart_of_accounts c2
  WHERE c3.hub_company_id = v_company
    AND c2.hub_company_id = v_company
    AND c3.code ~ '^[0-9]+\.[0-9]+\.[0-9]+$'
    AND c2.code = split_part(c3.code, '.', 1) || '.' || split_part(c3.code, '.', 2)
    AND (c3.parent_id IS DISTINCT FROM c2.id);
END $$;