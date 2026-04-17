

# Plano: auditoria e correção do Financeiro Móveis (extrato 371 lançamentos não reflete + realtime quebrado)

## Causas raiz (confirmadas via leitura de código)

### 1. Importador grava em schema errado → leituras não enxergam
`src/modules/financeiro/contas/hooks/useBatchImport.ts` é o **único** ponto do módulo que faz:
```ts
supabase.schema('mod_finance').from('vw_mod_finance_transactions').insert(...)
```
Todos os outros 30+ pontos do Financeiro (Dashboard, DRE, Fluxo, Lançamentos, Mutations, Métricas) leem de `supabase.from('vw_mod_finance_transactions')` — ou seja, da view exposta no schema `public` via PostgREST. Resultado: o batch insert vai para um alvo diferente do que as telas leem (ou simplesmente não persiste, pois `mod_finance` não é exposto via PostgREST → o erro é engolido pelo try/catch sem chegar no `result.errors`, e o `result.inserted += batch.length` é incrementado erroneamente porque `error` vem `null` quando o request 404 é tratado como "sem erro" pelo cliente em alguns cenários). Os 371 lançamentos ou foram recusados, ou foram para outro lugar — e não aparecem no `useCashEntries` que lê `public.vw_mod_finance_transactions`.

### 2. Realtime SSE depende de NestJS inexistente
`useFinanceRealtime.ts` abre um `EventSource` em `${VITE_API_URL}/finance/realtime-stream`. Em preview/produção Lovable não há `VITE_API_URL` configurada com backend NestJS rodando esse endpoint → SSE falha → 5 tentativas de reconexão → toast "Realtime desconectado: Não foi possível reconectar". O Madeiras já não sofre disso porque opera em modo Supabase fallback (memória `supabase-api-fallback-pattern`).

### 3. Falta invalidar `transactions` após import
O importador invalida `cash-entries`, `financial-transactions`, `financial-metrics`, mas **não** invalida `['chart-of-accounts']`, `['bank-accounts']` e principalmente as queries usadas nas abas Dashboard/DRE/Fluxo (que usam queryKeys próprias por componente).

## Correções (cirúrgicas, escopo Móveis)

### Correção 1 — Alinhar destino do batch insert com as leituras
Em `src/modules/financeiro/contas/hooks/useBatchImport.ts`:
- Remover `.schema('mod_finance')` em todos os 3 pontos (linhas 67, 118, 127). 
- Passar a usar `supabase.from('vw_mod_finance_transactions').insert(...)` igual ao resto do módulo.
- Tratar `error` corretamente: se `error` for não-nulo no insert do lote, **não** incrementar `result.inserted`; só incrementar quando o insert realmente retornar dados.
- Adicionar `.select('id')` ao insert para confirmar que o INSTEAD OF rule da view persistiu na base table (memória `view-dml-persistence-rules` exige `RETURNING *`).

### Correção 2 — Substituir SSE por Supabase Realtime
Reescrever `useFinanceRealtime.ts` para usar o padrão já existente em `src/core/hooks/useRealtimeSync.ts` (que assina `postgres_changes` no Supabase). Subscrever às tabelas base:
- `mod_finance_transactions` (filtrado por `hub_company_id=eq.${companyId}`)
- `mod_finance_bank_accounts`

E invalidar `['cash-entries', companyId]`, `['bank-accounts', companyId]`, `['financial-transactions']`, `['financial-metrics']` em cada evento. Remove totalmente a dependência de NestJS/SSE → fim do toast "Realtime desconectado". Mantém a mesma assinatura `useFinanceRealtime(companyId, enabled)` para não tocar `Financeiro.tsx`.

### Correção 3 — Ampliar invalidação pós-import
No `handleImport` de `ImportadorExtratoBancario.tsx` (linhas 350-352), adicionar:
```ts
queryClient.invalidateQueries({ queryKey: ['transactions'] });
queryClient.invalidateQueries({ queryKey: ['dre-gerencial'] });
queryClient.invalidateQueries({ queryKey: ['fluxo-caixa-visualizado'] });
queryClient.invalidateQueries({ queryKey: ['planejamento-financeiro'] });
queryClient.invalidateQueries({ queryKey: ['dashboard-gerencial'] });
```
(usa `predicate` para invalidar tudo que começa com `vw_mod_finance` se necessário).

### Correção 4 — Reprocessar os 371 lançamentos órfãos
**Investigação read-only via Supabase**: rodar `SELECT count(*) FROM mod_finance.transactions WHERE hub_company_id='<id_moveis>' AND created_at > '<hoje>'` para confirmar se os 371 estão na base table mas em schema não-lido, ou se simplesmente não foram inseridos.
- Se inseridos em `mod_finance.transactions`: a view `public.vw_mod_finance_transactions` deveria mostrar; verificar filtro `is_deleted` ou `company_id` faltando.
- Se não inseridos: pedir ao usuário para reimportar **após** as Correções 1-3 estarem aplicadas. 
Não vou tentar "recuperar" os 371 sem antes ver onde estão — apresentar resultado da investigação ao usuário antes de qualquer DML.

## Arquivos alterados (3)
- `src/modules/financeiro/contas/hooks/useBatchImport.ts` — remover `.schema('mod_finance')`, corrigir contagem de erros, adicionar `.select()`
- `src/modules/financeiro/contas/hooks/useFinanceRealtime.ts` — reescrever para Supabase Realtime (postgres_changes), remover SSE/EventSource
- `src/modules/financeiro/contas/components/ImportadorExtratoBancario.tsx` — ampliar `invalidateQueries` no `handleImport`

## Escopo NÃO alterado
- Nada em Madeiras (`nicho/madereira/`)
- Nada em auth, RLS, roteamento, hooks de Cia (`useCompanyScope`)
- Nada em `useFinanceData`, `useFinanceMutations`, componentes Dashboard/DRE/Fluxo
- Nada no parser PagBank ou Bradesco
- Nada no schema do banco (apenas leitura de diagnóstico)

## Verificação pós-correção
1. Abrir `/financeiro` Móveis → toast "Realtime conectado" some o "desconectado" (ou silencioso, ok).
2. Importar um extrato pequeno (5 linhas) → linhas aparecem na aba **Lançamentos** imediatamente.
3. Lançamentos refletem em **Dashboard**, **DRE**, **Fluxo de Caixa**.
4. Reimportar os 371 lançamentos do Bradesco → todos visíveis.
5. Madeiras `/financeiro` continua funcional (regressão zero).

