## Situação real no banco (auditada agora)

| Verificação | Resultado |
|---|---|
| Duplicatas em `mod_finance.transactions` por `(hub_company_id, source_ref)` | **113 grupos, 565 linhas excedentes** |
| Duplicatas em `mod_finance.cash_entries` por `(hub_company_id, source_ref)` | 0 |
| Sobreposição entre `transactions` e `cash_entries` (mesmo `source_ref`) | 0 |
| Linhas Móveis em `transactions` (todas com `source_ref`) | 1.228 |

Ou seja: o operador re-importou o mesmo extrato várias vezes, mas como estava indo para uma tabela que ninguém lê, o problema ficou invisível. Se eu simplesmente migrasse tudo, jogaria essas 565 duplicatas dentro dos Lançamentos.

## Plano cirúrgico — em 4 passos, com dedup ANTES do release

### 1. Índice único preventivo (migration)
`CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS ux_cash_entries_company_source_ref ON mod_finance.cash_entries (hub_company_id, source_ref) WHERE source_ref IS NOT NULL;`
Blindagem permanente: nenhum futuro re-import consegue duplicar por `source_ref`.

### 2. Backfill deduplicado (insert tool)
```sql
INSERT INTO mod_finance.cash_entries
  (id, hub_company_id, hub_unit_id, date, type, account, amount, source_ref,
   description, chart_account_id, cost_center_id, bank_account_id,
   payment_method_id, customer_supplier_id, payment_date, status,
   document_number, created_at, updated_at)
SELECT DISTINCT ON (t.hub_company_id, t.source_ref)
  gen_random_uuid(), t.hub_company_id, t.hub_unit_id, t.date, t.type, t.account,
  t.amount, t.source_ref, t.description, t.chart_account_id, t.cost_center_id,
  t.bank_account_id, t.payment_method_id, t.customer_supplier_id, t.payment_date,
  COALESCE(t.status,'pendente'), t.document_number, t.created_at, now()
FROM mod_finance.transactions t
WHERE t.source_ref IS NOT NULL
ORDER BY t.hub_company_id, t.source_ref, t.created_at DESC
ON CONFLICT (hub_company_id, source_ref) WHERE source_ref IS NOT NULL DO NOTHING;
```
- `DISTINCT ON` mantém 1 linha por `(company, source_ref)` — a mais recente.
- `ON CONFLICT` garante idempotência do próprio backfill.
- Resultado esperado: **1.228 − 565 = 663 linhas** entrando em `cash_entries` (das quais ~226 são as do import de 30/06 dos Móveis).

### 3. Corrigir a edge function `supabase/functions/finance-import-batch/index.ts`
- Trocar `.from('transactions')` → `.from('cash_entries')` (schema `mod_finance`, via view/RPC como o resto do módulo faz).
- Manter validação de JWT e checagem de acesso ao `hub_company_id`.
- Trocar a estratégia de upsert para respeitar o novo índice único: `.upsert(rows, { onConflict: 'hub_company_id,source_ref', ignoreDuplicates: true })` — assim, se o mesmo extrato for reimportado, nada duplica.
- Retornar contagem separada de `inserted` vs `skipped_duplicates` no response para o toast do frontend informar "X novos, Y já existiam".

### 4. Verificação antes de liberar para o usuário
Consultas de sanity que rodo antes de anunciar o release:
- `cash_entries` Móveis deve subir de 561 → **~1.224** (561 + 663 backfill).
- Zero duplicatas por `(hub_company_id, source_ref)` em `cash_entries`.
- Import de 30/06 (226 linhas) visível no ranger de datas 01/06–16/06 na aba Lançamentos.

## Fora de escopo (não vou tocar)
- Não deleto `mod_finance.transactions` — fica como backup até você validar visualmente (pode ser removida em migração futura).
- Não altero UI de Móveis nem de Madeiras.
- Não mexo no limite de 500 linhas do `useCashEntries` (assunto separado).

## Riscos e mitigações
- **Móveis congelado**: você já autorizou a quebra cirúrgica; toda a mudança é servidor (edge function + índice + backfill) — nenhum arquivo de UI de Móveis é tocado.
- **Impacto em Madeiras**: positivo — o mesmo bug afeta Madeiras hoje; o backfill dedupa e resgata históricos das duas empresas.
- **Rollback**: `transactions` intacta; basta reverter a edge function.

## Confirmação que preciso de você
Autoriza executar exatamente os 4 passos acima (índice único + backfill dedup + edge function apontando para `cash_entries` com `onConflict` + verificação)?
