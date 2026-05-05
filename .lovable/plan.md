## Objetivo

No menu Lançamentos (aba Fluxo de Caixa), em **ambos os nichos** (Madeiras e Móveis):
1. Adicionar **tooltips** explicando por que cada item fica verde (com plano de contas / conciliado) ou vermelho (sem plano).
2. Adicionar **filtro de conciliação** para listar apenas verdes, apenas vermelhos ou todos.

A implementação é **aditiva e isolada no shared do Financeiro** — não muda lógica de Móveis nem de Madeiras, apenas estende UI/estado de filtro com defaults inalterados (`reconciliationFilter='all'`), preservando o comportamento atual em qualquer nicho.

## Por que não quebra Móveis nem Madeiras

- O componente `FinanceiroCashFlow.tsx` e o hook `useFinanceState.ts` já são compartilhados pelos dois nichos (consumidos por `src/modules/financeiro/contas/pages/Financeiro.tsx`, que é a página usada em ambos).
- A nova prop `reconciliationFilter` terá default `'all'`, e o novo `Select` é aditivo na barra de filtros — nada na renderização atual muda quando o filtro está em "Todas".
- Os tooltips são puramente visuais; não alteram dados, queries nem mutations.
- Nenhum arquivo dentro de `nicho/moveis/**` ou `nicho/madereira/**` será editado. Móveis (freeze 26/04/2026) permanece intacto.

## Arquivos afetados (todos shared)

- `src/modules/financeiro/contas/types/finance.ts` — adicionar `reconciliationFilter?: 'all' | 'reconciled' | 'unreconciled'` em `FinancialFilters`.
- `src/modules/financeiro/contas/hooks/useFinanceState.ts` — novo estado + setter, default `'all'`, incluir em `resetFilters` e em `filteredEntries`.
- `src/modules/financeiro/contas/components/FinanceiroCashFlow.tsx` — novas props (opcionais), novo `<Select>` na toolbar, tooltips na legenda e nos badges dos cards.
- `src/modules/financeiro/contas/pages/Financeiro.tsx` — repassar `reconciliationFilter` e `onReconciliationChange` para o componente.

## Mudanças detalhadas

### 1) Estado e filtro (hook + types)

```ts
// types/finance.ts
export interface FinancialFilters {
  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  reconciliationFilter: 'all' | 'reconciled' | 'unreconciled';
}
```

```ts
// useFinanceState.ts (default mantém comportamento atual)
filters = { searchQuery:'', statusFilter:'all', typeFilter:'all', reconciliationFilter:'all' };

// dentro de filteredEntries:
const isReconciled = Boolean(entry.chart_account_id);
const matchesReconciliation =
  filters.reconciliationFilter === 'all' ||
  (filters.reconciliationFilter === 'reconciled' && isReconciled) ||
  (filters.reconciliationFilter === 'unreconciled' && !isReconciled);
return matchesSearch && matchesStatus && matchesType && matchesReconciliation;
```

`resetFilters` também volta `reconciliationFilter` para `'all'`. Adicionar `setReconciliationFilter` ao retorno.

### 2) UI do `FinanceiroCashFlow.tsx`

- Props novas opcionais (`reconciliationFilter?`, `onReconciliationChange?`) — se não vierem, comportam-se como `'all'` e a UI funciona como hoje.
- Novo `<Select>` na toolbar, ao lado de Tipo/Status:
  - "Todas conciliações"
  - "🟢 Com plano de contas"
  - "🔴 Sem plano de contas"
- `hasFilters` passa a considerar `reconciliationFilter !== 'all'`.

### 3) Tooltips

- Importar `Tooltip, TooltipTrigger, TooltipContent, TooltipProvider` de `@/core/ui/library/tooltip`.
- Envolver a área da legenda e cada `Badge` (Conciliado / Sem plano) com tooltip:
  - Verde: "Lançamento conciliado — possui plano de contas atribuído."
  - Vermelho: "Sem plano de contas — atribua um plano para conciliar."
- Usar `<TooltipProvider delayDuration={150}>` local na barra/legenda para não depender de provider global.

### 4) Página `Financeiro.tsx` (shared)

- Ler `reconciliationFilter` e `setReconciliationFilter` do hook e repassar para `FinanceiroCashFlow`. Sem nenhuma mudança de lógica de dados.

## Fora do escopo

- Não alterar nada em `nicho/moveis/**` nem `nicho/madereira/**`.
- Não mexer em queries, mutations, persistência, RLS, edge functions ou migrations.
- Não alterar a lógica de cores receita/despesa do valor do lançamento.

## Validação

1. Madeiras: `/financeiro` aba Lançamentos — tooltips aparecem, filtro funciona e "Limpar" reseta o filtro de conciliação.
2. Móveis: `/financeiro` aba Lançamentos — mesma UI/comportamento; com o filtro em "Todas" (default), a lista é idêntica à atual.
3. Edição/exclusão/baixa de lançamentos seguem funcionando normalmente em ambos os nichos.
