

## Correção cirúrgica — `product_sku` → `product_code` no payload da view

### Causa raiz confirmada
A view `vw_mod_crm_quote_items` expõe a coluna física `product_sku` (da base `mod_crm.mod_crm_quote_items`) com o alias `product_code`. O frontend envia `product_sku` no INSERT via view → PostgREST não acha a coluna no schema cache → erro.

### Escopo do fix
1. Localizar **todos** os pontos onde se monta payload para `vw_mod_crm_quote_items` (insert e update).
2. Renomear apenas a chave `product_sku` → `product_code` nesses payloads.
3. Não tocar em leitura, PDF, banco, regras de view, logística ou outro módulo.

### Pontos prováveis a revisar
- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts` (método `create` / `buildItemInsertPayload` / `update` se houver)
- `src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationLogic.ts` (mapeamento `product_sku: item.code || item.product_code` no `createQuotationMutation`)
- `useQuotationMutations` do `WoodQuotationModule` (mutation usada na rota `/comercial/orcamentos/lista`)
- Busca global por `product_sku` em qualquer payload destinado a `vw_mod_crm_quote_items` ou `quote_items`

### Plano de execução
1. `code--search_files` por `product_sku` em `src/modules/comercial/**` para listar todos os call sites.
2. Para cada call site que escreve em `vw_mod_crm_quote_items`: trocar a chave `product_sku` → `product_code` no objeto enviado. Manter o valor (sku do produto) intacto.
3. Não alterar leitura nem mapeamentos de retorno.

### Validação pós-fix
- Criar orçamento com 1 item de estoque → sem erro de schema cache.
- `SELECT product_code, product_sku, product_name, unit_price FROM vw_mod_crm_quote_items WHERE quote_id = '<novo>'` → confirmar valor em `product_code` (alias) e que a base table gravou em `product_sku`.
- Reabrir orçamento e gerar PDF → confirmar código, descrição, unidade, preço e total.

### Fora de escopo
- Banco / regras de view
- PDF / leitura / logística / Móveis
- Refactor amplo

