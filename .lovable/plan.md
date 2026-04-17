

## Objetivo
Substituir o gerador de PDF de orçamento de **Barão dos Móveis** por um modelo dinâmico interno que reproduza fielmente o layout do PDF de referência (`TKL.pdf` / Orçamento Nº 000120), gerando o documento direto do sistema com os dados do orçamento.

## Análise do modelo de referência
Layout fiel ao PDF enviado:
- Cabeçalho: logo "Barão dos Móveis Rústicos" à esquerda; bloco à direita com **Razão social, CNPJ, Telefone, E-mail**.
- Bloco de identificação: **ORÇAMENTO Nº: 000XXX**, Data, Validade do Orçamento.
- Linha "DADOS DO CLIENTE: <Nome – A/C Contato>".
- Título "DESCRIÇÃO DO PRODUTO/SERVIÇO".
- Tabela com 5 colunas: **Item | Referência (foto) | Descrição | Qtde | Valor Unitário** (linhas com altura grande para acomodar foto, bordas finas pretas, cabeçalho centralizado).
- Bloco "FORMAS DE PAGAMENTO" (PIX/Cartão/Boleto) configurável.
- Bloco "PRAZO DE ENTREGA" configurável.
- Slogan final centralizado: *"Seu ambiente com charme e exclusividade é no Barão!"*.
- Sem cores azuis fortes — preto/cinza no estilo do template original (apesar de Móveis ser nicho azul, este modelo é o impresso oficial usado pela loja, então mantenho fidelidade visual; o azul do nicho fica restrito à UI interna, conforme orientação anterior do usuário).

## Estado atual
- `QuotationPDFGenerator.tsx` (Móveis) gera um PDF genérico bordô, **não** segue o modelo TKL.
- Já existe import do logo `barao-moveis-rusticos-logo.jpg` em `src/assets`.
- `quote_items` hoje tem `product_name`, `description`, `quantity`, `unit_price`, `total_price` — **não** carrega URL de imagem.
- Geração é chamada via `generateQuotationPDF(quotation, action)` em `QuotationViewDialog` e `QuotationModule.handleGeneratePDF`.

## Mudanças propostas (cirúrgicas, somente Móveis)

### 1. Reescrever `QuotationPDFGenerator.tsx` (Barão dos Móveis)
Arquivo: `src/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator.tsx`

- Refazer o layout em `pdf-lib` espelhando o TKL.pdf:
  - Header com logo + bloco de empresa à direita (nome, CNPJ, telefone, e-mail).
  - "ORÇAMENTO Nº", "Data", "Validade do Orçamento" alinhados à esquerda.
  - Linha "DADOS DO CLIENTE" com nome + atendente (campo `contact_name` se houver).
  - Tabela 5 colunas com bordas finas pretas, header com fundo branco e texto em negrito, linhas grandes (~110pt) para suportar imagem.
  - Renderização condicional da foto do produto: se `item.image_url` existir → `embedJpg/embedPng` da imagem; se não, deixa célula em branco com placeholder discreto.
  - Bloco "FORMAS DE PAGAMENTO" com PIX, Cartão de Crédito, Boleto (texto vindo de `quotation.payment_terms` ou template padrão fixo).
  - Bloco "PRAZO DE ENTREGA" (texto vindo de `quotation.delivery_terms` ou padrão "Peças a pronta entrega em até 7 dias úteis. Peças sob fabricação 35 dias úteis.").
  - Slogan centralizado no rodapé.

### 2. Estender o tipo `QuotationPDFData` e `QuoteItem`
- Adicionar `contact_name?`, `delivery_terms?` no `QuotationPDFData`.
- Adicionar `image_url?: string` no `QuoteItem`.
- Sem mudança de schema no banco — campos opcionais. Quando o produto vindo do catálogo tiver foto futuramente, basta popular `image_url` no momento de montar o payload do PDF.

### 3. Hook `useGenerateQuotationPDF.ts`
- Garantir que ao montar `QuotationPDFData` os campos novos sejam mapeados (vazios se ausentes), sem quebrar chamadas existentes.

### 4. Chamadas existentes
- `QuotationViewDialog` e `QuotationModule.handleGeneratePDF` continuam funcionando — a assinatura de `generateQuotationPDF` é preservada.

## NÃO alterado
- Madeiras (`WoodQuotationPDFGenerator`, verde): intacto.
- Schema de banco: nenhum migration.
- UI das telas de orçamento: sem mudança visual.
- Atendimento, Marketing, Financeiro, CRM: intactos.

## Validação
1. `/comercial/orcamentos/lista` (Móveis) → abrir um orçamento existente → "PDF / Baixar".
2. PDF gerado deve reproduzir o layout do TKL.pdf: header, tabela com 5 colunas, formas de pagamento, prazo de entrega, slogan.
3. Itens sem foto devem renderizar a célula "Referência" em branco sem quebrar o layout.
4. Conferir que números, datas e cliente vêm do orçamento real.

## Risco
Baixo. Mudança isolada em 1-2 arquivos da pasta de Móveis. Sem migration, sem mudança de UI, sem impacto em Madeiras.

