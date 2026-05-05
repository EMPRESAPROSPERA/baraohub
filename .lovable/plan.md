## Objetivos

1. Corrigir o erro **"Erro ao atualizar conta: Backend não configurado"** ao editar/excluir Plano de Contas em `Configurações Financeiras` (Madeiras).
2. No menu **Lançamentos** (aba `fluxo-caixa`), pintar visualmente cada cartão da lista:
   - **Verde** quando o lançamento já tem `chart_account_id` (plano de contas atribuído → conciliado).
   - **Vermelho** quando NÃO tem `chart_account_id` (precisa conciliar).

Sem alterar nada de Móveis (freeze respeitado). Mudanças isoladas em arquivos do nicho Madeiras / shared do Financeiro.

## 1) Fix do erro de update/delete (Plano de Contas)

**Arquivo:** `src/modules/financeiro/contas/nicho/madereira/components/ConfiguracoesFinanceiras.tsx`

Hoje só os GETs e alguns POSTs têm fallback Supabase quando `HAS_BACKEND === false`. Os mutations PUT e DELETE de `chart-accounts`, `cost-centers`, `payment-methods`, `bank-accounts` e `monthly-targets` ainda chamam direto `api.put/api.delete`, disparando o request bloqueado.

Aplicar o mesmo padrão `if (HAS_BACKEND) { api... } else { supabase... }` nos seguintes mutations (linhas aproximadas 754–937):

- `updateChartAccountMutation` (PUT `/finance/chart-accounts/:id`) → `update().eq('id', id).eq('hub_company_id', companyId)` em `vw_mod_finance_chart_of_accounts`.
- `deleteChartAccountMutation` (DELETE `/finance/chart-accounts/:id`) → `delete().eq('id', id).eq('hub_company_id', companyId)`.
- `updateCostCenterMutation` / `deleteCostCenterMutation` → `vw_mod_finance_cost_centers`.
- `updatePaymentMethodMutation` / `deletePaymentMethodMutation` → `vw_mod_finance_payment_methods`.
- `updateBankAccountMutation` / `deleteBankAccountMutation` → `vw_mod_finance_bank_accounts`.
- `deletePaymentRuleMutation` → `vw_mod_finance_payment_rules`.

Após cada operação, manter `queryClient.invalidateQueries` já existentes para refletir na UI.

Replicar o mesmo padrão no shared `src/modules/financeiro/contas/components/ConfiguracoesFinanceiras.tsx` para as mesmas rotas (PUT/DELETE), garantindo consistência caso o componente shared seja reutilizado.

## 2) Indicador visual verde/vermelho no menu Lançamentos

**Arquivo:** `src/modules/financeiro/contas/components/FinanceiroCashFlow.tsx` (lista da esquerda, linhas 180–217).

Hoje a borda esquerda usa `getTransactionColor(entry.type)` (verde/vermelho por receita/despesa). Substituir essa lógica de cor por uma baseada em conciliação:

```tsx
const isReconciled = Boolean(entry.chart_account_id);
const reconciliationClass = isReconciled
  ? 'border-l-green-500 bg-green-50/40 dark:bg-green-950/10'
  : 'border-l-red-500 bg-red-50/40 dark:bg-red-950/10';
```

Aplicar `reconciliationClass` no `Card` (mantendo o estado `selectedTransaction` com prioridade visual, ex: `border-primary` quando selecionado).

Adicionar um `Badge` discreto no canto do card:
- Verde `Conciliado` quando `chart_account_id` existir.
- Vermelho `Sem plano` quando não existir.

Manter o emoji/cor do valor (`getTransactionColor(entry.type, true)`) inalterado — o sinal continua indicando receita/despesa; a borda passa a indicar conciliação.

Adicionar uma legenda curta acima da lista:
```
🟢 Conciliado  🔴 Sem plano de contas
```

Verificar o tipo `CashEntry` em `src/modules/financeiro/contas/types/finance.ts` — se `chart_account_id` ainda não estiver tipado como opcional, ajustar para `chart_account_id?: string | null`.

## Fora do escopo

- Não alterar nenhum arquivo do nicho `moveis` (freeze 26/04/2026).
- Não alterar lógica de filtros/edição da transação — apenas a cor de borda + badge de conciliação na listagem.
- Não criar nova migration; tudo via views Supabase existentes.

## Validação

1. Em `/financeiro?config_tab=plano-contas`, editar e excluir uma conta → deve persistir sem erro de API.
2. Em `/financeiro` aba Lançamentos, lançamentos com plano de contas aparecem com borda verde + badge "Conciliado"; sem plano aparecem vermelhos com badge "Sem plano".
3. Móveis (`/financeiro` no contexto Móveis) deve permanecer idêntico ao atual.