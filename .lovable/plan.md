## Problema

Erro `ReferenceError: blob is not defined` em `GenericReviewStep.tsx:97` ao gerar preview do orçamento de Móveis.

## Causa raiz

Em `src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx` (linhas 30-94):

```ts
try {
    if (isMoveis) {
        // No manual hydration here for Furniture   ← branch VAZIA
    } else {
        ...
        blob = await generatePreviewQuotePDF(payload, data.hub_company_id);
    }
    setPdfBlob(blob);
    ...
    reader.readAsDataURL(blob);   // ← linha 102: ReferenceError
}
```

Dois bugs:
1. A variável `blob` nunca é declarada (`let blob`), só atribuída no branch Madeiras.
2. No branch Móveis nada é gerado — `prepareFurniturePDFPayload` foi importado mas nunca chamado, e `generateQuotationPDF` (template oficial bordô, compartilhado) também não.

Por isso, em Móveis cai direto no `setPdfBlob(blob)` com `blob` indefinido → `ReferenceError`.

## Correção (1 arquivo)

`src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx`

1. Declarar `let blob: Blob;` antes do `if (isMoveis)`.
2. Implementar o branch Móveis:
   - Montar payload via `prepareFurniturePDFPayload({ ...data, customer: data.customer, number: data.budget_number, total: subtotal-discount, discount_amount: data.payment?.discount, payment_terms: data.payment?.terms, valid_until: data.valid_date })`.
   - Chamar `const result = await generateQuotationPDF(payload as any, 'silent', { documentLabel: 'ORÇAMENTO' });`
   - `blob = result as Blob;` (modo `silent` retorna `Blob`).
3. Garantir que `setPdfBlob(blob)` e `reader.readAsDataURL(blob)` só rodem se `blob` existir (guarda defensiva).

## Validação

- Abrir orçamento de Móveis (rota `/comercial/orcamentos/lista`, novo orçamento Móveis com produto custom "TAMPO/PEROBA ROSA") → preview deve renderizar PDF bordô com itens populados, sem toast de erro.
- Orçamentos de Madeiras devem continuar funcionando (branch `else` intacto).

## Escopo / restrições

- Apenas `GenericReviewStep.tsx`. Não alterar `QuotationPDFGenerator.tsx` (compartilhado), nem fluxo Madeiras, nem `FurniturePDFService.ts` (já corrigido na rodada anterior).
- Móveis está congelado (26/04/2026), mas isto é correção de bug crítico no fluxo compartilhado `_base` — requerida para que Móveis sequer abra preview. Mudança cirúrgica, sem alterar lógica de negócio.
