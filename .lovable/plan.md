## Objetivo

Quando o orçamento estiver **aprovado/ganho** e o usuário clicar em **"PDF Aprovado"** (botão de baixar PDF), o sistema deve gerar **exatamente o mesmo PDF do orçamento** (template oficial bordô da Barão dos Móveis Rústicos), com apenas duas diferenças:

1. O título do documento muda de **"ORÇAMENTO"** para **"PEDIDO"**.
2. O label **"PEDIDO Nº"** continua igual (já está correto).
3. O cabeçalho ACRESCENTA (RUSTICOS) **"BARÃO DOS MOVEIS RUSTICOS"** sobrescrito ao lado, na mesma formatação bordô do orçamento (já existe — só vai ser herdado automaticamente pelo template oficial).

## Situação atual

- **PDF do orçamento (não aprovado)** → usa `generateQuotationPDF()` em `QuotationPDFGenerator.tsx`. Esse é o template oficial bordô com "BARÃO DOS MOVEIS / RUSTICOS", logo, blocos sublinhados de cliente, tabela bordô e a palavra **"ORÇAMENTO"** logo acima do bloco do cliente (ver imagem 397 enviada).
- **PDF do orçamento aprovado** → hoje usa `ApprovedQuotationPDF.tsx` (`@react-pdf/renderer`), que é um layout **diferente**, sem o cabeçalho oficial, com badge verde "ORÇAMENTO APROVADO". Não é o que o cliente quer.

O cliente quer que o PDF aprovado seja **idêntico** ao do orçamento, só trocando o título para "PEDIDO".

## Mudanças

### 1. `QuotationPDFGenerator.tsx`

- Adicionar um parâmetro opcional `documentLabel?: 'ORÇAMENTO' | 'PEDIDO'` (default `'ORÇAMENTO'`) na função `generateQuotationPDF`.
- Renderizar esse rótulo centralizado abaixo do cabeçalho da empresa (como no template aprovado pelo cliente — ver imagem 397, palavra "ORÇAMENTO" centralizada acima do bloco "NOME / FONE").
- Verificar se o rótulo já está presente no template; se sim, apenas tornar dinâmico.
- Manter "BARÃO DOS MOVEIS" + "RUSTICOS" (já existe via `COMPANY_DEFAULTS.subtitle`).

### 2. `QuotationModule.tsx` — função `handleGenerateApprovedPDF`

- Substituir o uso de `ApprovedQuotationPDF` (react-pdf) pelo `generateQuotationPDF()` do template oficial bordô.
- Reutilizar o **mesmo payload** já montado em `handleGeneratePDF` (hidratação via `SalesRepository.getById`, dados de empresa, itens, etc.) — extrair para um helper compartilhado `buildQuotationPdfPayload(quotation)` para não duplicar código.
- Chamar `generateQuotationPDF(payload, 'download', { documentLabel: 'PEDIDO' })`.
- Nome do arquivo baixado: `pedido-${number}.pdf` (em vez de `${quotation_number}.pdf`).

### 3. `ApprovedQuotationPDF.tsx`

- **Manter o arquivo** (não excluir — está referenciado em outros pontos), mas deixar de ser usado pelo botão "PDF Aprovado". Adicionar um comentário no topo indicando que está deprecated em favor do template oficial.

## O que NÃO muda

- Banco de dados, RPCs, RLS, fluxo de aprovação — nada.
- Nicho Madeiras — só altera o caminho de Móveis (a função `handleGenerateApprovedPDF` só é acionada para orçamentos aprovados de Móveis nesse módulo).
- Layout do PDF do orçamento normal — continua exatamente igual; apenas ganha um parâmetro opcional.

## Resultado esperado

- Botão **"PDF"** (orçamento não aprovado) → gera PDF bordô com **"ORÇAMENTO"** no centro.
- Botão **"PDF Aprovado"** (orçamento ganho) → gera o **mesmo PDF bordô**, idêntico em layout, logo, cores e formatação, trocando apenas a palavra **"ORÇAMENTO"** por **"PEDIDO"** e o nome do arquivo para `pedido-{numero}.pdf`.