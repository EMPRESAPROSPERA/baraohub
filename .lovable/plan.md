

## Plano de correção — 3 fixes críticos para Dashboard + Novo Lançamento

### Fix #1: Dashboard zerado — passar `companyId` ao `useFinancialMetrics`
**Causa:** `Financeiro.tsx` chama `useFinancialMetrics()` sem args. Hook cai no fallback `user_id`, coluna inexistente em `vw_mod_finance_transactions` → retorna vazio.

**Correção:** em `Financeiro.tsx`, passar `effectiveCompanyId` (já disponível no contexto da página, usado pelas demais queries do módulo):
```ts
useFinancialMetrics(undefined, undefined, effectiveCompanyId)
```

### Fix #2: Form Novo Lançamento — payload errado
**Causa:** `TransactionForm.tsx` envia `value` (a tabela espera `amount`), não injeta `hub_company_id`, e usa `category_id` em vez de `chart_account_id`.

**Correção:** ajustar payload no submit:
- `value` → `amount`
- adicionar `hub_company_id: effectiveCompanyId`
- `category_id` → `chart_account_id`
- garantir `type: 'receita' | 'despesa'` (já mapeado no hook)

### Fix #3: Mutation aponta para schema inacessível
**Causa:** `useFinancialTransactions.ts` (e a cópia em `comum/`) faz `.from('mod_finance.transactions')` — schema `mod_finance` não exposto via PostgREST.

**Correção:**
1. **Migration:** criar `INSTEAD OF INSERT/UPDATE/DELETE` rules em `public.vw_mod_finance_transactions` roteando para `mod_finance.transactions` (padrão `view-dml-persistence-rules`).
2. **Frontend:** trocar `.from('mod_finance.transactions')` por `.from('vw_mod_finance_transactions')` nos dois arquivos:
   - `src/modules/financeiro/contas/hooks/useFinancialTransactions.ts`
   - `src/modules/financeiro/contas/comum/hooks/useFinancialTransactions.ts`
3. Manter invalidação de cache: `['financial-transactions']` + `['financial-metrics']` + `['cash-entries']` com `effectiveCompanyId`.

### Validação após correções
- Dashboard `/financeiro`: cards mostram R$ 340k receita / R$ 131k despesa (dados já no banco).
- Novo Lançamento → criar receita teste → aparece em Fluxo de Caixa + Dashboard atualiza.
- Excluir lançamento teste → some de ambos.
- Madeiras: zero impacto (filtro `hub_company_id`).

### Escopo NÃO alterado
Madeiras, RLS base, tema azul Móveis, Atendimento (frozen), schema das tabelas base.

### Arquivos tocados
- `src/modules/financeiro/contas/components/Financeiro.tsx` (1 linha)
- `src/modules/financeiro/contas/components/TransactionForm.tsx` (payload submit)
- `src/modules/financeiro/contas/hooks/useFinancialTransactions.ts`
- `src/modules/financeiro/contas/comum/hooks/useFinancialTransactions.ts`
- Nova migration: rules INSTEAD OF em `vw_mod_finance_transactions`

### Risco
Baixo. Padrão INSTEAD OF já validado nas categorias. Operação reversível.

