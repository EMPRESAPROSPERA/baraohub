

## P0 — Separação funcional MOVEIS por gate `companyCode === 'MOVEIS'`

Aplicar P0 com as 3 garantias adicionais aprovadas. Zero impacto em MADEIRAS.

### Contrato canônico MOVEIS

| Aspecto | Canônico |
|---|---|
| Leitura | `vw_mod_stock_catalog_items` |
| Gravação | `mod_stock.catalog_items` |
| Preço | `sale_price` |
| Unidade | `uom_code` |
| Código UI | `sku` → `product_code` |
| Código base item | `product_sku` |

### Garantias adicionais aprovadas

**G1 — Validação estrita (sem fallback silencioso)**
No `handleProductSelect` quando `isMoveis`, validar:
- `product.sale_price` ausente/0/null → toast destrutivo "Produto sem preço de venda cadastrado" e abortar inclusão
- `product.uom_code` ausente/vazio → toast destrutivo "Produto sem unidade cadastrada" e abortar
- `product.sku` ausente/vazio → toast destrutivo "Produto sem SKU cadastrado" e abortar
Nada de `|| 0`, `|| ''`, `|| 'UN'`, `|| 'MANUAL'`.

**G2 — `product_code = sku` apenas para produto de catálogo**
- Item vindo de seleção de catálogo (MOVEIS): `product_code = product.sku` obrigatório (G1 já bloqueia ausência).
- Item manual (MOVEIS): mantém caminho explícito atual, com flag `is_custom_manual` e `product_code = null` ou marcador explícito existente. Não quebrar.

**G3 — Normalizador único aplicado em todos os pontos de render/export MOVEIS**
`normalizeFurnitureQuoteItem` consumido obrigatoriamente em:
- `QuotationModule.tsx` (render do item na lista do orçamento)
- `QuotationViewDialog.tsx` (visualização)
- `useQuotationPDF.ts` (mapping `items` antes de enviar à edge function)

### Escopo das alterações

#### 1. `src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts`
- `handleProductSelect`: gate `isMoveis` com validações G1 + atribuição estrita `unit=uom_code`, `price=sale_price`, `code=sku`.
- `mappedItems`: gate `isMoveis` força `product_code = produto.sku` para itens de catálogo; itens manuais mantêm caminho atual.

#### 2. `src/modules/comercial/vendas/nicho/madereira/utils/quoteItemNormalizer.ts`
- Adicionar `normalizeFurnitureQuoteItem(rawItem)` retornando shape estável (`product_sku`, `product_code`, `name`, `quantity`, `unit`, `unit_price`, `total`, `description` legível, `furniture_specs` parseado). Reaproveita helpers existentes.

#### 3. `src/modules/comercial/vendas/nicho/madereira/QuotationModule.tsx`
- Quando `isMoveis`, passar cada item por `normalizeFurnitureQuoteItem` antes de renderizar.

#### 4. `src/modules/comercial/vendas/nicho/madereira/components/QuotationViewDialog.tsx`
- Mesmo gate, mesmo normalizador antes de renderizar.

#### 5. `src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationPDF.ts`
- No `previewPayload.items`, gate `isMoveis` aplica `normalizeFurnitureQuoteItem` antes do `map` final que vai para a edge function.

#### 6. `src/modules/operacional/catalogo/nicho/madereira/components/steps/PricingStep.tsx`
- Gate `isMoveis`: `onChange` grava exclusivamente `cost_price`, `sale_price`, `min_stock`, `uom_code`, `stock_quantity`. Sem aliases camelCase.

### Obtenção do gate
`useCompanyScope()` + `COMPANY_CODES.MOVEIS` de `src/core/constants/companies.ts`:
```ts
const isMoveis = companyCode === COMPANY_CODES.MOVEIS;
```

### Fora de escopo
- banco, migrations, RPCs compartilhadas
- `vw_mod_stock_catalog_items`
- `StockRepository.ts` (já blindado)
- P1/P2
- qualquer arquivo MADEIRAS sem gate

### Arquivos alterados
1. `src/modules/comercial/vendas/nicho/madereira/hooks/useSalesQuotationForm.ts`
2. `src/modules/comercial/vendas/nicho/madereira/utils/quoteItemNormalizer.ts`
3. `src/modules/comercial/vendas/nicho/madereira/QuotationModule.tsx`
4. `src/modules/comercial/vendas/nicho/madereira/components/QuotationViewDialog.tsx`
5. `src/modules/comercial/vendas/nicho/madereira/hooks/useQuotationPDF.ts`
6. `src/modules/operacional/catalogo/nicho/madereira/components/steps/PricingStep.tsx`

### Validação

**MOVEIS**
1. Editar produto → salvar → reabrir → confirmar `name`, `cost_price`, `sale_price`, `uom_code` persistidos.
2. Tentar selecionar produto sem `sale_price`/`uom_code`/`sku` → toast de erro claro, item não entra.
3. Selecionar produto válido no orçamento → confirmar `unit = uom_code`, `price = sale_price`, `product_code = sku`.
4. Item manual continua funcionando pelo caminho atual.
5. Gerar PDF → sem JSON cru na coluna DESCRIÇÃO, unidade/preço/código consistentes.

**MADEIRAS (smoke test)**
- Abrir orçamento existente, gerar PDF: ramo `else` idêntico, sem regressão.

### Risco
Baixo. Todas as alterações comportamentais estão atrás de `isMoveis`.

