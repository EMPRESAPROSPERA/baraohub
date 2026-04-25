## Auditoria — Comercial/Orçamentos & Catálogo de Produtos (empresa MÓVEIS)

### O que está certo (não mexer)

**Empresas confirmadas no banco**
- `MOVEIS` → `f7e8d9c0-1234-5678-9abc-def012345678` ("Barão dos Móveis")
- `MADEIRAS` → `ca5a72d0-55af-4367-bb99-255b2c43c580` ("Barão das Madeiras")

**Tabelas/views usadas para Orçamentos (corretas)**
- Frontend escreve em `vw_mod_crm_proposals` (alias `TABLES.PROPOSALS`)
- A view aponta para `mod_crm.mod_crm_quotes` (tabela física correta)
- Colunas físicas: `amount_total`, `amount_discount`, `amount_net` (é por isso que `SalesRepository.create` mapeia `payload.total → amount_total`)
- Itens em `vw_mod_crm_quote_items` → grava em `mod_crm.mod_crm_quote_items`, coluna física é `product_sku` (a view a expõe como `product_code`) — o repositório já trata isso corretamente

**Catálogo de Produtos**
- Frontend usa `vw_mod_stock_catalog_items` para leitura/escrita (correto)
- Para DELETE/UPDATE direto usa `TABLES.CATALOG_ITEMS_PHYSICAL = 'catalog_items'` que é uma view pública para `mod_stock.catalog_items` (correto)
- MOVEIS tem 290 produtos cadastrados, MADEIRAS tem 3

### Problemas encontrados (precisam correção antes de produção)

**1. Total fantasma 0.01 em orçamentos novos**
- O orçamento `ORC-2026-MOEVD7VZ` (Móveis, criado agora) ficou salvo com `amount_total = 0.01` na tabela física, sem itens
- O código envia `total: 0` no `reserveQuote`, então o `0.01` está vindo de outra origem (não há trigger, default ou constraint que produzam isso)
- Suspeita: alguma chamada de update legada (fallback/normalizer) está sobrescrevendo o total durante a reserva
- Risco em produção: relatórios e dashboards somam orçamentos rascunho com valor falso

**2. Hook `useCustomers` não recebe `companyId` no `WoodCustomerStepAdapter`**
- Verifiquei a alteração anterior: agora o adapter passa `effectiveCompanyId` corretamente, mas o hook `useCustomers(initialCompanyId)` é chamado apenas no nível superior — não no adapter — o que pode levar a duas listas de cache diferentes coexistindo

**3. Dois caminhos paralelos para orçamento**
- Existe `SalesQuotationDialog.tsx` (atual) e `SalesQuotationDialog.legacy.tsx` (antigo) com lógica duplicada de reserva, deleção e pré-carregamento de cliente
- O legado escreve em `TABLES.ORCAMENTOS_PROPOSTAS` (tabela legada `mod_comercial.orcamentos_propostas`) enquanto o atual usa `vw_mod_crm_proposals` → tabela `mod_crm.mod_crm_quotes` (tabelas DIFERENTES)
- Risco: orçamentos podem ser gravados em uma tabela e listados de outra

**4. Coluna `total` removida da view, mas código ainda lê `total`**
- A view `vw_mod_crm_proposals` expõe `amount_total AS total`, mas a view base `vw_mod_comercial_proposals` (e a tabela física) NÃO têm `total`
- Update no `SalesRepository.update` mapeia `total → amount_total`: correto
- Risco baixo, mas qualquer `select('total')` sem alias pode quebrar em uma migração

### Plano de correção

**Etapa 1 — Investigar e bloquear o "0.01 fantasma"**
- Adicionar log temporário em `SalesRepository.create` e na update do `useSalesQuotationForm` mostrando o valor exato enviado para o Supabase
- Fazer um teste real: criar orçamento novo, ver no log se vai 0 ou 0.01
- Se for 0.01, identificar quem está fazendo o segundo update e remover
- Se for 0, criar uma migração que adiciona uma constraint impedindo `amount_total = 0.01` em rascunhos

**Etapa 2 — Unificar caminho de orçamento (Móveis)**
- Confirmar que `SalesQuotationDialog.legacy.tsx` não é mais usado em nenhuma rota
- Se não for, marcar como `@deprecated` e remover do bundle (mover para `_archive/`)
- Garantir que TODAS as escritas de orçamento usem `vw_mod_crm_proposals` (e não a view legada `vw_mod_comercial_proposals` ou a tabela `mod_comercial.orcamentos_propostas`)

**Etapa 3 — Padronizar `useCustomers` no adapter**
- Garantir que o `WoodCustomerStepAdapter` use o mesmo `companyId` em todas as queries
- Confirmar que o `useCustomers` interno do `WoodQuotationCustomerStep` recebe `userCompany` (já recebe — verificado)

**Etapa 4 — Validação Catálogo Móveis**
- Listar os 290 produtos de Móveis e checar se categorias, preços e SKUs estão consistentes
- Verificar se a página `/operacional/catalogo` está filtrando corretamente por `hub_company_id` (já está — confirmado)

**Etapa 5 — Lints e testes finais**
- Rodar `npm run lint` e `npm run typecheck`
- Validar manualmente: criar orçamento novo, salvar com itens, reabrir, editar cliente — confirmar que `amount_total` reflete a soma dos itens
- Validar listagem em `/comercial/orcamentos/lista` — confirmar que orçamentos aparecem com valor real

### Arquivos previstos para alteração
- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts` — log temporário + remoção do caminho legado se aplicável
- `src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts` — log na reserva
- `src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.legacy.tsx` — depreciar/arquivar se confirmado sem uso
- `supabase/migrations/` — possível migração para limpar orçamentos com `amount_total = 0.01` sem itens (pré-go-live)

### Resultado esperado
- Sistema de Orçamentos da empresa MÓVEIS escrevendo apenas em `mod_crm.mod_crm_quotes` (via `vw_mod_crm_proposals`)
- Sem registros fantasmas com `total = 0.01`
- Catálogo de produtos da Móveis intacto e seguro
- Pronto para produção