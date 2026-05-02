## Diagnóstico

Confirmei via consulta direta ao banco e leitura do código (`Financeiro.tsx`, `useFinancialMetrics.ts`, `DashboardGerencial.tsx`).

**Causa raiz #1 — Hook quebrado por join inexistente**

`src/modules/financeiro/contas/hooks/useFinancialMetrics.ts` faz:

```ts
.from('vw_mod_finance_transactions')
.select(`*, chart_of_accounts (name, type)`)
```

A view `vw_mod_finance_transactions` não tem foreign key embedded para `chart_of_accounts` — só expõe o uuid `chart_account_id`. Esse `select` com join aninhado falha (PostgREST retorna erro), o `useQuery` cai em estado de erro e os cards exibem `metrics?.totalReceita ?? 0` → **R$ 0,00**, **R$ 0,00**, **R$ 0,00**.

**Causa raiz #2 — Mês padrão sem dados**

Mesmo se o join fosse corrigido, o seletor de mês inicia em **maio/2026** (`format(new Date(), 'yyyy-MM')`), mas o banco só tem lançamentos até **17/04/2026** (confirmado: 1.108 transações, todas em mar–abr/2026). Resultado: mês corrente fica zerado.

**Componente DashboardGerencial.tsx (não usado nesta tela)**

Está em código mas não é renderizado em `/financeiro`. Tem o mesmo bug de referenciar `entry.chart_of_accounts.name` e `entry.cost_centers.name` que não existem na view. Fora do escopo desta correção (deixar como está, só consertar o dashboard ativo).

## Correções

**1. Remover join inválido em `useFinancialMetrics.ts`**

- Trocar o `select` por `select('*')` puro na view `vw_mod_finance_transactions`.
- Substituir o agrupamento por `chart_of_accounts.name` por agrupamento via `chart_account_id`, fazendo um segundo `select` simples em `vw_mod_finance_chart_of_accounts` (ou tabela equivalente) limitado aos IDs presentes, e montar o nome em memória. Se a view de chart of accounts não estiver disponível com facilidade, usar o próprio `chart_account_id` como rótulo de fallback (categorização ainda funciona, nomes resolvem em passo seguinte).
- Manter o restante da lógica (filtro por `type` aceitando `receita`/`in` e `despesa`/`out`, somatórios, séries mensais).

**2. Padrão de mês com dados ao abrir o Dashboard**

Em `Financeiro.tsx`:
- Manter `selectedMonth` como estado, mas o **default** passa a ser calculado a partir da última transação disponível para a empresa atual. Implementação: hook leve `useLastTransactionMonth(companyId)` que faz `select('date').order('date', desc).limit(1)` em `vw_mod_finance_transactions`. Se houver resultado, default = `format(date, 'yyyy-MM')`; caso contrário, mês corrente.
- O usuário continua podendo trocar para qualquer um dos últimos 12 meses.
- Adicionar mensagem discreta "Sem lançamentos no período selecionado" abaixo dos cards quando `metrics.totalReceita === 0 && metrics.totalDespesa === 0`, para deixar claro que não é bug e sim ausência de dados.

**3. Tratamento de erro visível**

Em `DashboardContent`, expor `error` do `useQuery` e mostrar um aviso vermelho discreto se a query falhar (hoje o erro é silencioso). Isso evita regressão futura do mesmo tipo.

## Arquivos alterados

- `src/modules/financeiro/contas/hooks/useFinancialMetrics.ts` — remover join inválido, ajustar agrupamento por categoria.
- `src/modules/financeiro/contas/nicho/madereira/pages/Financeiro.tsx` — default do mês baseado na última transação + mensagem de "sem lançamentos" + exibição de erro.
- (Novo) `src/modules/financeiro/contas/hooks/useLastTransactionMonth.ts` — hook leve para descobrir último mês com dados.

## Fora do escopo

- `DashboardGerencial.tsx` (componente legacy não montado nesta rota).
- Qualquer alteração em Barão dos Móveis (congelado).
- Schema/RLS — banco está OK, problema é só no front-end.

## Validação

1. Abrir `/financeiro` no Madeiras: cards devem abrir já posicionados em **abril/2026** mostrando ~R$ 424.846 de receita e ~R$ 149.348 de despesa (valores conferidos no banco).
2. Trocar para maio/2026: cards exibem R$ 0,00 com a legenda "Sem lançamentos no período selecionado".
3. Trocar para março/2026: deve mostrar ~R$ 1.090.207 de receita e ~R$ 422.081 de despesa.
