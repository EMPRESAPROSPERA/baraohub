# Auditoria do Financeiro – Barão das Madeiras

## Causa raiz do erro do usuário

Mensagem real do PostgREST:
`Could not find the 'card_brand_id' column of 'vw_mod_finance_transactions' in the schema cache`
(o "could_brand_id" relatado é como o erro foi lido — é `card_brand_id`).

A view `public.vw_mod_finance_transactions` e a tabela base `mod_finance.transactions` **não possuem** as colunas:
- `card_brand_id`
- `installment_index`
- `total_installments`

Mas o hook `src/modules/financeiro/contas/hooks/useFinanceMutations.ts` (usado pelo modal "Nova Despesa/Receita" do Madeiras) faz `INSERT` enviando exatamente essas colunas, o que dispara o erro e impede o cadastro de qualquer despesa/receita. O mesmo hook também envia `card_brand_id` no `UPDATE`.

`card_brand_id` só existe em `mod_finance.payment_configurations` (tabela de configuração de bandeira × método × regra), não no lançamento individual. A bandeira do cartão deve ser usada apenas para *resolver* a configuração (taxa de juros / antecipação), nunca persistida no lançamento.

## Bugs adicionais detectados na auditoria do dashboard

1. `useFinancialExpenses.ts` – ainda faz join inválido `chart_of_accounts:chart_account_id (category, name)` na view (PostgREST não tem FK exposta). Resultado: card "Despesas" e gráfico por categoria caem em erro silencioso ⇒ aparece R$ 0.
2. `useFinancialTransactions.ts` – mesmo problema: `select('*, financial_categories:chart_of_accounts(...), cost_centers(...)')`. Quebra a listagem de transações.
3. Cópias espelhadas em `src/modules/financeiro/contas/comum/hooks/useFinancialExpenses.ts` e `comum/hooks/useFinancialTransactions.ts` com o mesmo defeito.
4. `DashboardGerencial.tsx` (root e nicho/madereira) também faz `select('*, chart_of_accounts(...), cost_centers(...)')` e usa `entry.chart_of_accounts?.category` — referência quebrada.
5. `useFinanceMutations.createBankAccountMutation` insere em `vw_mod_finance_bank_accounts` (precisa validar se a view aceita insert e quais colunas — pode ser próximo ponto de quebra, mas fora do escopo do bug atual).

## Correções propostas (apenas Madeiras / camada compartilhada já usada por Madeiras)

### 1. `src/modules/financeiro/contas/hooks/useFinanceMutations.ts`
- Remover `card_brand_id`, `installment_index`, `total_installments` dos payloads de INSERT e UPDATE em `vw_mod_finance_transactions`.
- Manter `card_brand_id` apenas no `paymentConfigs.find(...)` (uso local para calcular juros). Já está correto ali.
- Remover também o campo `account` do payload se não estiver no schema da base — manter `description` apenas. (A view tem `account`, então pode ficar; verificar e manter `account = description` se útil ao import.)

### 2. `src/modules/financeiro/contas/hooks/useFinancialExpenses.ts`
- Trocar o `select` aninhado por flat select e fazer lookup de nome de categoria via `vw_mod_finance_chart_of_accounts` (mesmo padrão já aplicado em `useFinancialMetrics.ts`).
- Aceitar tanto `'despesa'` quanto `'out'` como já faz.

### 3. `src/modules/financeiro/contas/hooks/useFinancialTransactions.ts`
- Remover join `financial_categories:chart_of_accounts(...)` e `cost_centers(...)`.
- Resolver nomes via lookups (Map por id) usando `vw_mod_finance_chart_of_accounts` e `vw_mod_finance_cost_centers`.
- Manter compatibilidade com componentes que esperam `transaction.financial_categories?.name` (preencher esses campos no client após o lookup).

### 4. `src/modules/financeiro/contas/comum/hooks/useFinancialExpenses.ts` e `comum/hooks/useFinancialTransactions.ts`
- Aplicar exatamente as mesmas correções dos itens 2 e 3 (são duplicatas usadas por Madeiras em alguns pontos).

### 5. `src/modules/financeiro/contas/components/DashboardGerencial.tsx` e `nicho/madereira/components/DashboardGerencial.tsx`
- Substituir `select('*, chart_of_accounts(...), cost_centers(...)')` por flat select + lookup local.
- Ajustar uso de `entry.chart_of_accounts?.category` para usar o Map de categoria carregado.

## O que NÃO será alterado

- Nada em Barão dos Móveis (módulo congelado).
- Estrutura de banco (não criamos colunas novas; o conceito correto é não persistir `card_brand_id` no lançamento).
- Lógica de juros/antecipação — continua sendo calculada via `paymentConfigs`.
- View `vw_mod_finance_transactions` e seus rules `INSTEAD OF` — permanecem intactos.

## Resultado esperado

- Cadastro de despesa/receita no Madeiras volta a funcionar (sem erro de `card_brand_id`).
- Cards do dashboard (Receitas, Despesas, Saldo, Contas Vencidas) e DRE Gerencial passam a exibir valores reais.
- Listagem de transações volta a renderizar com nome de categoria/centro de custo.

## Arquivos a editar

- `src/modules/financeiro/contas/hooks/useFinanceMutations.ts`
- `src/modules/financeiro/contas/hooks/useFinancialExpenses.ts`
- `src/modules/financeiro/contas/hooks/useFinancialTransactions.ts`
- `src/modules/financeiro/contas/comum/hooks/useFinancialExpenses.ts`
- `src/modules/financeiro/contas/comum/hooks/useFinancialTransactions.ts`
- `src/modules/financeiro/contas/components/DashboardGerencial.tsx`
- `src/modules/financeiro/contas/nicho/madereira/components/DashboardGerencial.tsx`
