## Objetivo
Corrigir os KPIs do dashboard Home **somente para a Barão dos Móveis**, eliminando `NaN%`, valores hard-coded (`NPS=0`, `Presença=0%`, `H.E=0h`, `P.E=R$0k`) e métricas defasadas do fluxo Móveis. Madeiras permanece **100% inalterada**.

## Escopo
- Frontend somente, presentation layer:
  - `src/modules/plataforma/home/_base/pages/Home.tsx`
  - `src/modules/plataforma/home/_base/hooks/useHomeData.ts` (apenas guards anti-NaN e bug-fix do `%` de Gestão Interna — mudanças neutras que beneficiam ambos os nichos)
  - Novo hook isolado: `src/modules/plataforma/home/_base/hooks/useMoveisHomeKPIs.ts`
- Sem migrations, sem RLS, sem mexer em layout/componentes globais, sem tocar Madeiras.
- Bifurcação por `selectedCompany?.code === COMPANY_CODES.MOVEIS`. Caminho Madeiras = código atual intacto.

## Plano de implementação

### 1. Fixes neutros em `useHomeData.ts` (afetam ambos, mas são pure bug-fixes)
- **Guard anti-NaN** em `producaoKPIs.onTimeDelivery` (l.399-403) e `fornecedoresKPIs.onTimeDelivery` (l.409-413): retornar `0` quando array vazio.
- **Bug do %**: alterar `gestaoInternaKPIs.concluidas` para retornar **percentual** real (`acoesCompleted / totalAcoes * 100`) — hoje retorna inteiro e o `Home.tsx` adiciona `%` em cima. Madeiras também se beneficia (mesmo bug visual).

> Esses são bug-fixes puros, não mudam KPI nem layout. Se o usuário preferir que NEM esses dois toques aconteçam (manter Madeiras totalmente intocada bit-a-bit), digo na resposta e aplicamos só dentro do branch Móveis usando o novo hook.

### 2. Novo hook `useMoveisHomeKPIs.ts`
Consultas reais para Móveis usando `effectiveCompanyId` e `hub_company_id`:

| Card | Fonte |
|---|---|
| Comercial (Orçamentos) | `vw_mod_crm_quotes` filtrado por mês (`created_at`) e `status in ('approved','won')` |
| Produção | `mod_production.orders` via view: `status in (...)` e `completed` no mês; `% no prazo` com guard |
| Logística | `mod_logistics.deliveries` no mês: total, `delivered`, pendentes |
| RH | `mod_rh.employees` ativos (já existe via TABLES.RH_EMPLOYEES) |
| Financeiro | `mod_finance.sales` (receita mês), `finance_monthly_targets` (meta), `mod_finance.accounts_receivable` em aberto |
| Gestão Interna | reaproveita resultados de `useModuleKPIs` ou re-consulta `mod_gestao_*` |
| Produtos | `vw_mod_stock_catalog_items` com colunas reais (`stock_quantity`, `sale_price`, `min_stock`, `is_active`) |

Todas as queries seguem o padrão atual (Promise.all + guards). Sem novas tabelas.

### 3. Bifurcação em `Home.tsx`
- Detectar `isMoveis = selectedCompany?.code === COMPANY_CODES.MOVEIS`.
- Quando `isMoveis`, montar array `modulesMoveis` com:
  - Gestão Interna (mesmo card)
  - **Marketing** (restaurado): ROAS / CAC / CTR do `useModuleKPIs`
  - **Comercial** re-rotulado "Comercial" com KPIs de orçamentos (Orçamentos / Aprovados / % Aprovação)
  - Produção (com guard anti-NaN já no hook)
  - Logística com KPIs claros (Entregas / Entregues / Pendentes)
  - RH apenas "Colaboradores: N" (ocultar presença/HE)
  - Financeiro: Receita / Meta / A Receber (substituir o P.E. fake)
  - Produtos: Produtos / Valor / Críticos (dados reais do estoque)
  - **Fornecedores** (restaurado): Ativos / Pedidos / Prazo do `useModuleKPIs`
- Para Madeiras (`else`), `modules` permanece exatamente o array atual, sem alterações.

### 4. Remoções e renomeações
- Nenhum arquivo deletado.
- Nenhum schema alterado.
- Texto "NPS" removido apenas do card Comercial no caminho Móveis (substituído por dados de orçamentos).

## O que NÃO será feito
- Não tocar Madeiras (nem o array `modules` antigo nem o `useModuleKPIs` de campos por nicho — apenas os 2 bug-fixes neutros descritos no item 1, e mesmo esses são reversíveis se o usuário disser para ficarem só em Móveis).
- Não criar tabelas, views, RLS, edge functions.
- Não mudar layout, cores, grid, header, sidebar.
- Não mexer em "Faturamento Hoje / Atendimentos / Pedidos / Meta Mensal" (cards do topo) — fora do escopo do print.
- Não mexer em Atendimento, Marketing global, ou qualquer módulo congelado.

## Riscos
- Baixo. Hook novo é isolado; bifurcação é condicional por `companyCode`. Se algum query novo falhar, cai no fallback `0` (mesma UX do hook atual). Madeiras permanece bit-a-bit no mesmo caminho.
