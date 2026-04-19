

## Auditoria completa — Estoque → Comercial (Orçamentos)

Antes de qualquer correção, vou mapear o fluxo inteiro de dados de produto entre os dois módulos. Essa é uma auditoria de leitura — sem alterações.

### Escopo da auditoria

**1. Origem dos dados (Estoque)**
- Tabela base real dos produtos (provavelmente `mod_stock.catalog_items` ou `mod_estoque_*`)
- View pública usada pelo frontend (`vw_mod_stock_catalog_items` ou equivalente)
- Mapeamento de colunas: `sale_price` vs `sellPrice` vs `price` vs `unit_price`
- Campos de estoque: `stock_quantity`, `quantity`, `current_quantity`
- Campos descritivos: `name`, `sku`, `product_code`, `wood_essence`, `wood_caliber`, `wood_length`, `dimensions`, `furniture_type`
- Triggers/views que expõem o catálogo

**2. Hooks de leitura no frontend**
- `useCompanyProducts` (usado em `StockProductSearch`)
- `useQuotationQueries.woodProductsQuery` (usado no módulo de orçamento Madeireira)
- `useQuotationQueries.inStockProductsQuery`
- Comparar: cada hook lê de qual tabela/view e que colunas espera
- Identificar inconsistências de naming entre hooks

**3. Componentes de seleção de produto**
- `StockProductSearch.tsx` — usa `product.price` e `product.stock_quantity`
- Modal de adição de item dentro do `WoodQuotationModule` — usa `sellPrice`?
- Outros pontos de entrada (busca direta, scanner, importação)

**4. Pipeline de envio para o orçamento**
- Como o produto selecionado vira item do orçamento (mapeamento campo a campo)
- `buildItemInsertPayload` em `SalesRepository` — o que espera receber
- Persistência via `vw_mod_crm_quote_items` (já corrigida na sessão anterior)

**5. Pipeline de leitura no PDF**
- `buildPDFPayload` em `QuotationViewDialog` — fallbacks de `code`, `description`, `measurement`
- `QuotationPDFGenerator` — colunas finais renderizadas

### Entregáveis da auditoria

Relatório estruturado com:
1. **Mapa de tabelas/views** (origem real de cada dado)
2. **Matriz campo×componente** (qual componente usa qual nome de campo)
3. **Pontos de quebra identificados** (onde nome de campo diverge da fonte)
4. **Lista priorizada de correções** (cirúrgicas, com arquivo + linha)
5. **Plano de teste** end-to-end por bug

### Como vou executar

- `supabase--read_query` para inspecionar tabelas, views e definições de coluna
- `code--view` em todos os hooks e componentes do fluxo
- `code--search_files` para encontrar todos os usos de `sellPrice`, `sale_price`, `price`, `stock_quantity`
- Sem nenhuma alteração de código nesta fase

### O que NÃO faço nesta etapa

- Não corrijo nada agora
- Não toco em layout, lógica de Móveis, logística, dashboard
- Não modifico tabelas

Após apresentar o relatório, você revisa e aprova quais correções entram no próximo ciclo cirúrgico.

