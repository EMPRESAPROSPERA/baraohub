## Problema identificado

O PDF de orçamento do Barão dos Móveis está saindo com a tabela de itens **completamente vazia** (confirmado no PDF enviado). O problema **não é específico de produtos personalizados** — nenhum item aparece, sejam de catálogo ou sob encomenda.

### Causa raiz

No fluxo `handleGeneratePDF` em `QuotationModule.tsx`:

1. Para Móveis, o payload é montado por `prepareFurniturePDFPayload` (em `FurniturePDFService.ts`).
2. Esse payload é então repassado a `generateQuotationPDF` (template oficial bordô em `QuotationPDFGenerator.tsx`).

Os nomes dos campos não batem:

| Campo esperado pelo template | Campo enviado pelo service |
|---|---|
| `quote_items` | `items` |
| `number` | `quotation_number` |
| `code` (no item) | `code` ✓ |

No template (`QuotationPDFGenerator.tsx:479`), `const items = quotation.quote_items || [];` — como o payload entrega `items` em vez de `quote_items`, a lista fica vazia e a tabela renderiza só linhas em branco. Mesma coisa com `number` que vira "PREVIEW".

Itens **personalizados** funcionam igual aos de catálogo nesse fluxo — o que falha é o mapeamento, então nenhum item passa, dando a impressão de que só os personalizados sumiram (na prática, todos sumiram).

## Correção

**Arquivo único:** `src/modules/comercial/vendas/nicho/moveis/services/FurniturePDFService.ts`

Ajustar `prepareFurniturePDFPayload` para devolver o shape consumido por `QuotationPDFGenerator` (template oficial bordô):

- Renomear `items` → `quote_items` (mantendo o conteúdo já normalizado).
- Adicionar `number` como alias de `quotation_number`.
- Garantir que cada item tem `product_name`, `code`, `measurement`, `quantity`, `unit`, `unit_price`, `total_price`, `description` (campos lidos pelo gerador).
- Manter `quotation_number`, `items`, `customer_address` para não quebrar o `ApprovedQuotationPDF` (que usa o shape antigo).

Não mexer em `QuotationPDFGenerator.tsx` (compartilhado com Madeiras) nem no fluxo de Madeiras.

## Validação

1. Listagem de orçamentos Móveis → "PDF" em um orçamento que tenha itens personalizados (sob encomenda) e itens de catálogo.
2. Conferir que a tabela bordô do PDF mostra: CÓDIGO, DESCRIÇÃO (com nome do produto), MEDIDA, QUANT., UNITÁRIO, TOTAL preenchidos para todos os itens.
3. Conferir que `PEDIDO Nº` mostra o número real do orçamento (não "PREVIEW").
4. Verificar que orçamentos aprovados (botão "PDF Aprovado") continuam exibindo o template `ApprovedQuotationPDF` corretamente.

## Escopo

- Ajuste cirúrgico em **1 arquivo** do nicho Móveis.
- Não toca shared, não toca Madeiras, não toca template oficial bordô.
- Respeita o congelamento parcial: corrige bug bloqueante reportado, sem refactor.
