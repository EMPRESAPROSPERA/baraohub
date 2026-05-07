## Problema

No PDF do orçamento Móveis a coluna **DESCRIÇÃO** está saindo como `SOB-ILEKZC - PEROBA ROSA` (SKU + acabamento). Deve sair **nome do produto + acabamento** (ex.: `TAMPO - PEROBA ROSA` ou `TAMPO • Acabamento: PEROBA ROSA`).

Adicionalmente, padronizar geração/download de PDFs convertendo para `Blob` antes de `URL.createObjectURL`.

## Causa raiz

1. `**src/modules/comercial/vendas/nicho/madereira/utils/quoteItemNormalizer.ts**` (linhas 164-168) — `normalizeFurnitureQuoteItem` não considera `productName` (camelCase, shape vindo do form do nicho Móveis). Quando o item chega no preview (vide log: `productName: "TAMPO", code: "SOB-ILEKZC", description_manual: "PEROBA ROSA"`), o normalizer cai no fallback `'Item sem descrição'` → e o PDF acaba pegando `code` como nome.
2. Para itens já persistidos no DB onde `product_name` foi gravado com o valor do SKU (caso legado de saves anteriores em que `productName` se perdeu antes do `buildItemInsertPayload`), `product_name === product_code`, e o PDF mostra SKU duplicado.
3. `**SalesRepository.buildItemInsertPayload**` (linhas 100-108) já lê `productName` no fallback de `product_name`, então novos saves vão gravar correto. Mas para o **preview** (que normaliza o item em memória, sem passar por save), o normalizer precisa do mesmo fallback.
4. O template `QuotationPDFGenerator.tsx` (linha 524) monta `[item.product_name, cleanDesc].join(' — ')`. Com `product_name` correto = "TAMPO" e `cleanDesc` = "PEROBA ROSA" (vindo de `description_manual`), o output será `TAMPO — PEROBA ROSA`. ✅

## Correção

### Arquivo único: `src/modules/comercial/vendas/nicho/madereira/utils/quoteItemNormalizer.ts`

Substituir o cálculo de `product_name` (linhas 164-168) por:

```ts
const rawProductName =
  (raw.product_name as string | undefined) ||
  (raw.name as string | undefined) ||
  (raw.productName as string | undefined) ||  // ← shape camelCase do form
  (raw.furniture_type as string | undefined);

// Se o "nome" gravado for igual ao SKU/código (saves legados sem productName),
// suprime para o PDF não exibir SKU duplicado na coluna DESCRIÇÃO.
const looksLikeSku =
  rawProductName &&
  product_code &&
  rawProductName.trim().toUpperCase() === String(product_code).trim().toUpperCase();

const product_name = looksLikeSku
  ? (raw.furniture_type as string | undefined)
    || (parsed?.category as string | undefined)
    || (parsed?.categoryName as string | undefined)
    || 'Item'
  : (rawProductName || 'Item sem descrição');
```

Isso resolve tanto o caso novo (item do preview com `productName`) quanto o legado (registros onde `product_name=SKU`).

### Sobre "padronizar geração/download convertendo para Blob"

Auditei os 11 pontos que chamam `URL.createObjectURL` em `src/modules/comercial/vendas`:

- `QuotationPDFGenerator.tsx:669,676`, `WoodQuotationPDFGenerator.tsx:462`, `QuotationModule.tsx:905`, `QuotationViewDialog.tsx:214`, `WoodQuotationN8NService.ts:353`, `useQuotationPDF.ts:138`, `WoodQuotationModule/.../QuotationPreviewDialog.tsx:46`, `PDFTemplatesManager.tsx:202,217`, `SalesQuotationDialog.legacy.tsx:2007` — **todos já recebem ou constroem `Blob` corretamente** antes do `createObjectURL`. Exceção já corrigida na rodada anterior: `GenericReviewStep.tsx` agora declara `let blob: Blob` e cobre o branch Móveis.

Não há mais lugares para padronizar — o fluxo já está convertendo para Blob. Se você identificou um ponto específico que ainda manda Uint8Array/base64 cru, me indique para eu corrigir cirurgicamente.

## Validação

1. Abrir o orçamento da MEIRE FERNANDES (ORC-2026-MOVOQLZ2) e gerar PDF.
2. Verificar coluna DESCRIÇÃO: deve sair `TAMPO — PEROBA ROSA` (ou similar com nome real + acabamento), não `SOB-ILEKZC - PEROBA ROSA`.
3. Criar novo orçamento Móveis com produto custom (nome="MESA RUSTICA", acabamento manual) e validar preview + PDF final.
4. Validar Madeiras inalterado (mesmo normalizer é usado, mas Madeiras passa `product_name` direto em `productName` via hook — já coberto pelo fallback novo).

## Escopo

Arquivo único, alteração cirúrgica de 5 linhas no normalizer compartilhado. Não toca DB, template PDF, save flow, nem fluxo Madeiras (que já passa `product_name` direto). Móveis está congelado, mas isto é correção de bug visível ao cliente em PDF entregue.