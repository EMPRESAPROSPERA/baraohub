

## Diagnóstico

A rota `/comercial/orcamentos/lista` é do **Barão dos Móveis** e usa `QuotationModule.tsx`. Dois bugs distintos:

### Bug 1 — Itens não aparecem em "Visualizar"
- `openQuotationDetails()` chama `SalesRepository.getById(id)` que busca itens em `vw_mod_crm_quote_items`.
- `normalizeQuoteItem()` (linhas 156-173) não preserva campos extras como `measurement`, `unit`, `image_url`, `product_code`.
- Quando a hidratação retorna sem itens (view filtrando por company), o `selectedQuotation` é sobrescrito e a lista vai a zero — em vez de fazer **merge** preservando os itens já normalizados do payload original.

### Bug 2 — PDF gerado diferente do template
- `handleGeneratePDF()` (linha 706-765) usa `MadereiraOrderPDF` / `MadereiraProposalPDF` (templates **verdes da Madeiras**).
- O template original do Móveis (maroon "Barão dos Móveis Rústicos" com a coluna **MEDIDA**) está em `QuotationPDFGenerator.tsx` (`generateQuotationPDF`) e **nunca é chamado**.
- `QuotationViewDialog` chama `generateQuotationPDF` corretamente como fallback, mas os botões "PDF / Baixar / Imprimir" do toolbar disparam `handleGeneratePDF` do módulo, que usa o template errado.

## Mudanças (2 arquivos, cirúrgicas, escopo Móveis)

### 1. `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

**a) `normalizeQuoteItem`** — preservar campos usados pelo PDF Móveis:
```ts
return {
  ...,
  unit: (raw.unit as string) || undefined,
  measurement: (raw.measurement as string) || undefined,
  image_url: (raw.image_url as string) || undefined,
  description: ...,
};
```

**b) `openQuotationDetails`** — fazer merge ao invés de overwrite, e só hidratar se realmente faltarem itens:
```ts
const fullQuotation = await SalesRepository.getById(...);
const hydrated = normalizeQuotation(fullQuotation);
// merge: preservar itens originais se hidratação vier vazia
if (!hydrated.quote_items?.length && normalizedQuotation.quote_items?.length) {
  hydrated.quote_items = normalizedQuotation.quote_items;
}
setSelectedQuotation(hydrated);
```

**c) `handleGeneratePDF`** — substituir o branch `else` (que usava `MadereiraOrderPDF`/`ProposalPDF`) por chamada ao `generateQuotationPDF` (template original do Móveis com coluna MEDIDA). Manter o branch `n8n_gen_list_actions` intacto (rota externa).
- Remover imports não utilizados: `MadereiraOrderPDF`, `MadereiraProposalPDF`, `pdf` do `@react-pdf/renderer`.
- Adicionar import: `import { generateQuotationPDF } from './QuotationPDFGenerator';`
- Montar payload com todos os campos esperados (customer_name, customer_phone, customer_email, customer_address, customer_document, valid_until, payment_terms, notes, total, quote_items completos com `measurement`, `description`, `unit`, `image_url`).

### 2. `src/modules/comercial/vendas/nicho/madereira/components/QuotationViewDialog.tsx`

- Estender o tipo `QuoteItem` interno para aceitar `measurement?: string`, `unit?: string`, `image_url?: string`, `product_code?: string` — apenas para que sejam repassados ao `generateQuotationPDF` no `handleDownload`/`handlePrint`/`handleGeneratePreview` sem perda.
- Nenhuma mudança visual na aba "Visão Geral".

## NÃO alterado

- Madeiras (templates verdes, `WoodQuotationPDFGenerator`, `MadereiraPDFTemplates`): intactos.
- Layout do `QuotationViewDialog` (visual, abas, cards): intacto.
- `QuotationPDFGenerator.tsx` (template maroon com MEDIDA): já está correto, sem mudanças.
- Schema, hooks de dados, `SalesRepository`, importador: intactos.

## Validação

1. `/comercial/orcamentos/lista` → abrir um orçamento existente → itens devem aparecer na tabela "Lista de Produtos".
2. Clicar em "Gerar PDF" no toolbar → deve abrir/baixar o PDF maroon "Barão dos Móveis Rústicos" com colunas: Item | Referência | Descrição | **Medida** | Qtde | Valor Unitário.
3. Clicar em "Imprimir" → mesmo template.
4. Aba "Visualização PDF" dentro do dialog → mesmo template.
5. Confirmar que orçamentos de Madeiras (rota `/comercial/madeiras/orcamentos`) continuam usando o template verde, sem regressão.

## Risco

Baixo. Edição cirúrgica em 2 arquivos do nicho Móveis. Sem migração, sem mudança de schema, sem impacto em Madeiras.

