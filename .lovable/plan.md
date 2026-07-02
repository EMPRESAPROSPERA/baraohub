## Problema

Ao salvar um lançamento no Financeiro (Móveis), o Postgres retorna:
`cannot insert into view "vw_mod_finance_transactions"`.

A view é apenas uma projeção com JOINs sobre `mod_finance.cash_entries` (+ chart_of_accounts / cost_centers / bank_accounts / payment_methods) e não tem regras/triggers de DML. O hook `useCreateFinancialTransaction` (e também update/delete) escreve direto na view, então qualquer INSERT/UPDATE/DELETE falha.

## Correção (escopo mínimo)

Criar `INSTEAD OF` rules na view `public.vw_mod_finance_transactions` mapeando DML para a tabela-base `mod_finance.cash_entries`, seguindo o padrão já usado no projeto (memória `view-dml-persistence-rules` — INSTEAD OF ... RETURNING *).

### Migration

1. `CREATE OR REPLACE RULE vw_mod_finance_transactions_insert AS ON INSERT TO public.vw_mod_finance_transactions DO INSTEAD INSERT INTO mod_finance.cash_entries (colunas físicas: hub_company_id, hub_unit_id, date, type, account, amount, source_ref, description, chart_account_id, cost_center_id, bank_account_id, payment_method_id, customer_supplier_id, payment_date, status, recurrence_type, recurrence_end_date, document_number) VALUES (NEW.*) RETURNING *` — RETURNING preenche apenas as colunas físicas; as colunas derivadas do JOIN (chart_account_name, cost_center_name, etc.) retornam NULL, o que é aceitável para o `.select().single()` do hook.
2. `CREATE OR REPLACE RULE vw_mod_finance_transactions_update AS ON UPDATE ... DO INSTEAD UPDATE mod_finance.cash_entries SET ... WHERE id = OLD.id RETURNING *`.
3. `CREATE OR REPLACE RULE vw_mod_finance_transactions_delete AS ON DELETE ... DO INSTEAD DELETE FROM mod_finance.cash_entries WHERE id = OLD.id RETURNING *`.

Sem alterações em código de app, tipos, RLS, ou em Madeiras.

## Fora de escopo

- Não alterar `mod_finance.cash_entries` nem suas policies.
- Não mexer no fluxo de UI/hook.
- Não tocar em Móveis fora deste ponto (respeitando o freeze — esta correção é uma quebra funcional relatada pelo usuário no Financeiro compartilhado que serve Móveis; ajuste puramente de camada de persistência da view compartilhada).