

## Objetivo
Auditoria de funcionamento do módulo Financeiro (Barão dos Móveis) para validar que tudo está pronto para produção, com foco no Dashboard que não está refletindo os números após a importação do plano de contas.

## Investigação inicial necessária

Preciso auditar 4 frentes antes de propor correções:

### 1. Dashboard Financeiro — por que não reflete os números
- Verificar fonte de dados do dashboard (`FinanceiroDashboard.tsx` consome `cashEntries` via `calculateFinancialTotals`)
- Confirmar se `cashEntries` carrega de `vw_mod_finance_transactions` ou `cash_entries`
- Verificar filtro `hub_company_id` e cache key
- Validar contagem real no banco vs. exibido

### 2. Fluxo Novo Lançamento → Persistência
- Form `FinanceiroDialogs.tsx` insere em qual tabela
- Categoria/subcategoria selecionadas são gravadas corretamente
- Após criar, dashboard atualiza (invalidação de cache)

### 3. Configurações
- Plano de Contas: hierarquia visível (93 contas, 3 níveis)
- Categorias/Subcategorias: CRUD funcional (já corrigido)
- Centros de Custo: lista e CRUD
- Formas de Pagamento: lista e CRUD

### 4. Isolamento Madeiras
- Confirmar que filtros `hub_company_id` isolam os tenants
- Madeiras não vê dados de Móveis e vice-versa

## Entregável da auditoria

Checklist objetivo (✅/❌) para cada item, com:
- **Causa-raiz** quando falhar
- **Correção cirúrgica** proposta (sem refator global)
- **Risco** estimado

## Como vou conduzir (read-only)

1. Ler `Financeiro.tsx`, `FinanceiroDashboard.tsx`, `useAllFinanceData`, `useFinancialTransactions`
2. Consultar banco: contagem `mod_finance.transactions` por `hub_company_id` Móveis, últimas inserções, integridade de FKs (chart_account_id, cost_center_id, payment_method_id)
3. Ler `FinanceiroDialogs.tsx` para confirmar payload do INSERT
4. Verificar invalidação de queries após mutations
5. Cruzar com console logs (`[FluxoCaixaVisualizado] ✅ Entradas encontradas: 284` já indica que dados existem)

## Resultado esperado

Documento único com:
- ✅ O que está OK
- ❌ O que precisa correção (ordenado por severidade)
- Plano de correção sequencial para cada ❌

## Escopo NÃO alterado

- Madeiras: zero alterações
- Schema/RLS: sem mudanças
- Tema azul Móveis preservado
- Atendimento module: congelado

## Risco
Auditoria é read-only. Correções subsequentes serão apresentadas como planos individuais para aprovação antes de executar.

