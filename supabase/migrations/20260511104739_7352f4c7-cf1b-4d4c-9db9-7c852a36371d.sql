
BEGIN;

-- ============================================================
-- CHECAGEM PRÉ (Auditoria)
-- ============================================================
DO $$
DECLARE
  v_total_with_chart bigint;
  v_orphans_before  bigint;
BEGIN
  SELECT COUNT(*) INTO v_total_with_chart
  FROM mod_finance.cash_entries
  WHERE chart_account_id IS NOT NULL;

  SELECT COUNT(*) INTO v_orphans_before
  FROM mod_finance.cash_entries ce
  WHERE ce.chart_account_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM mod_finance.chart_of_accounts c WHERE c.id = ce.chart_account_id
    );

  RAISE NOTICE '[AUDIT-PRE] cash_entries com chart_account_id: %', v_total_with_chart;
  RAISE NOTICE '[AUDIT-PRE] cash_entries órfãos antes: %', v_orphans_before;
END $$;

-- ============================================================
-- FASE A — Espelhar 8 IDs órfãos
-- ============================================================
INSERT INTO mod_finance.chart_of_accounts
  (id, name, type, code, parent_id, hub_company_id, dre_group, cashflow_group, is_active, is_shared)
SELECT
  l.id,
  l.name || ' - LEGADO',
  l.account_type,
  l.code || '-LEG',
  NULL,
  l.hub_company_id,
  'Legado',
  'Legado',
  false,
  false
FROM mod_finance.chart_of_accounts_legacy_archive l
WHERE l.id IN (
  '0e4efee2-19bd-4015-95a3-1f626a246606', -- Aluguel
  'eec57162-5876-4820-b48b-bd8fc65ffea6', -- Salários - MOI
  'f2f1f289-177d-4e7d-8754-84090111a23f', -- Comissões sobre Vendas
  '3b53b1d0-4da2-44cc-8c99-ad587ac234e9', -- Juros sobre Empréstimos
  'fa7347fc-c0d9-4d6e-9614-a2123392c681', -- Compra de Mercadorias
  '633a390a-fcd4-4f4a-b01d-c9ebcc86d277', -- Pró-Labore Sócios
  '1b8ba808-87af-4cc2-bacd-748002faf236', -- Compra de Máquinas e Equipamentos
  'd3165d67-bb28-4def-a5b0-f8c21ea01f9d'  -- Simples Nacional (DAS)
)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- FASE B — Validação Estrita
-- ============================================================
DO $$
DECLARE
  v_legado_count   bigint;
  v_orphans_after  bigint;
BEGIN
  -- Conta quantos dos 8 IDs agora existem na tabela oficial
  SELECT COUNT(*) INTO v_legado_count
  FROM mod_finance.chart_of_accounts
  WHERE id IN (
    '0e4efee2-19bd-4015-95a3-1f626a246606',
    'eec57162-5876-4820-b48b-bd8fc65ffea6',
    'f2f1f289-177d-4e7d-8754-84090111a23f',
    '3b53b1d0-4da2-44cc-8c99-ad587ac234e9',
    'fa7347fc-c0d9-4d6e-9614-a2123392c681',
    '633a390a-fcd4-4f4a-b01d-c9ebcc86d277',
    '1b8ba808-87af-4cc2-bacd-748002faf236',
    'd3165d67-bb28-4def-a5b0-f8c21ea01f9d'
  );

  -- Conta se ainda sobrou algum lançamento órfão
  SELECT COUNT(*) INTO v_orphans_after
  FROM mod_finance.cash_entries ce
  WHERE ce.chart_account_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM mod_finance.chart_of_accounts c WHERE c.id = ce.chart_account_id
    );

  RAISE NOTICE '[AUDIT-POS] contas LEGADO presentes: %', v_legado_count;
  RAISE NOTICE '[AUDIT-POS] cash_entries órfãos depois: %', v_orphans_after;

  IF v_legado_count <> 8 THEN
    RAISE EXCEPTION 'Abortando: esperado exatamente 8 contas LEGADO, encontrado %', v_legado_count;
  END IF;

  IF v_orphans_after > 0 THEN
    RAISE EXCEPTION 'Abortando: ainda existem % cash_entries órfãos. Transação cancelada.', v_orphans_after;
  END IF;
END $$;

-- ============================================================
-- FASE C — Troca atômica da FK
-- ============================================================
ALTER TABLE mod_finance.cash_entries
  DROP CONSTRAINT IF EXISTS cash_entries_chart_account_id_fkey_53853d;

ALTER TABLE mod_finance.cash_entries
  DROP CONSTRAINT IF EXISTS cash_entries_chart_account_id_fkey;

ALTER TABLE mod_finance.cash_entries
  ADD CONSTRAINT cash_entries_chart_account_id_fkey
  FOREIGN KEY (chart_account_id)
  REFERENCES mod_finance.chart_of_accounts(id)
  ON UPDATE NO ACTION
  ON DELETE NO ACTION
  NOT VALID;

ALTER TABLE mod_finance.cash_entries
  VALIDATE CONSTRAINT cash_entries_chart_account_id_fkey;

COMMIT;
