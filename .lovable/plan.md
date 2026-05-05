## Objetivo

No Barão dos Móveis, o ícone de PDF acessível pelos 3 pontinhos da lista de orçamentos (`QuotationModule.tsx`) gera um PDF diferente/incorreto, enquanto o botão "Gerar PDF" dentro do orçamento (`QuotationViewDialog.tsx`) gera o PDF correto. A correção unifica as duas rotas para usarem exatamente o mesmo gerador, **somente quando a empresa for Móveis**.

## Diagnóstico

- **Lista (errado em Móveis)**: `handleGeneratePDF` em `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx` (linha ~796) tenta primeiro renderizar via `generatePDFFromTemplate` usando o template canvas marcado como padrão. Para Móveis esse template não está apropriado (foi pensado para Madeiras), gerando saída incorreta.
- **Dialog (correto em Móveis)**: `handleDownload` em `QuotationViewDialog.tsx` (linha 264) usa o hook `useGenerateQuotationPDF` (que invoca a edge `generate-pdf-quotation` com payload normalizado por `normalizeFurnitureQuoteItem`). Esse é o caminho que produz o PDF correto.

## Mudança proposta (cirúrgica, só Móveis)

Em `QuotationModule.tsx`, no `handleGeneratePDF`:

1. Detectar nicho Móveis via `useCompanyScope` → `companyCode === COMPANY_CODES.MOVEIS` (já é o padrão usado em `useQuotationPDF.ts`).
2. **Se Móveis**: pular completamente o ramo `customTemplate` (`generatePDFFromTemplate`) e o fallback `generateQuotationPDF`, e em vez disso reutilizar exatamente o mesmo caminho do dialog — chamar `generatePDFMutation.mutateAsync(fullQuotation)` (já existe no componente, linha 365: `useGenerateQuotationPDF(userCompany)`), que aciona a edge `generate-pdf-quotation`. Isso garante saída idêntica ao botão de dentro do orçamento.
3. **Se Madeiras**: comportamento atual permanece intacto (template customizado → fallback bordô). Nenhum risco para Madeiras.

Para a ação `pdf-approved` (status approved/won) o mesmo desvio aplica em Móveis, mantendo a mesma rota única.

## Arquivos afetados

- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx` — adicionar guarda `isMoveis` no início de `handleGeneratePDF` e desviar para `generatePDFMutation`.

Nenhuma alteração em: `QuotationViewDialog.tsx`, `useQuotationPDF.ts`, `useGenerateQuotationPDF.ts`, edge functions, banco, RLS ou tipos.

## Riscos e mitigação

- **Freeze Móveis**: exceção autorizada por você nesta resposta. Mudança limitada a um único ponto e cercada por `if (isMoveis)`.
- **Madeiras**: não afetada — o `else` mantém o fluxo existente byte a byte.
- **Sem migração / sem mudança de schema / sem mudança de UI da lista**.

## Validação esperada

- Em Móveis: clicar no ícone de PDF da lista deve baixar o mesmo PDF que o botão "Gerar PDF" do dialog.
- Em Madeiras: o ícone da lista continua usando o template oficial bordô (sem alteração visual nem de comportamento).
