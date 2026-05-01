Plano de correção — Barão dos Móveis Rústicos

Objetivo: garantir que todo o fluxo de Móveis Rústicos use a marca correta no orçamento, PDF, pedido e ordem de serviço, sem alterar banco, RPC, views, RLS ou regras de Madeiras.

O que foi identificado

- A tela do wizard já abre como “Orçamento Móveis”, mas a pré-visualização do PDF da revisão chama um gerador genérico/local de Madeiras.
- Esse gerador usa `WoodQuotationPDFGenerator`, logo e cor verde de Barão das Madeiras, por isso o preview aparece errado.
- O PDF correto de Móveis já existe em `QuotationPDFGenerator.tsx`, com logo de Móveis Rústicos e cor bordô, e é usado em outro ponto do fluxo.
- O PDF “aprovado” ainda passa logo de Madeiras em `QuotationModule.tsx` e o componente `ApprovedQuotationPDF` possui fallback “Barão Madeiras”.
- A Ordem de Serviço/produção está em componentes compartilhados dentro do nicho madereira e usa cabeçalhos e seções verdes fixos, além de texto “MADEREIRA” dentro do PDF da OS.

Escopo que vou executar

1. Corrigir a pré-visualização do PDF dentro do wizard de orçamento de Móveis

- Em `GenericSalesWizard`, repassar o contexto do nicho/empresa para os componentes de etapa, especialmente a revisão.
- Em `GenericReviewStep`, detectar quando o fluxo é Móveis.
- Para Móveis, gerar o preview com o template oficial de Móveis Rústicos (`generateQuotationPDF`) e não com o gerador de Madeiras.
- Manter Madeiras no fluxo atual verde/local de Madeiras.
- Garantir que o título do orçamento continue “Orçamento Barão dos Móveis Rusticos”.

2. Corrigir dados e identidade no PDF de Móveis

- No payload do PDF de Móveis, usar explicitamente:
  - empresa: “BARÃO DOS MÓVEIS” / “BARÃO DOS MÓVEIS RÚSTICOS”, conforme o layout atual;
  - CNPJ e endereço de Móveis quando a empresa atual for MOVEIS;
  - logo `barao-moveis-rusticos-logo.jpg`.
- Evitar que qualquer fallback “Barão das Madeiras” apareça no PDF de Móveis.
- Preservar o template verde de Madeiras para quando o nicho/empresa for Madeiras.

3. Corrigir PDF aprovado / convertido em ganho

- Em `QuotationModule.tsx`, trocar o logo hardcoded de Madeiras por uma escolha baseada no contexto da empresa.
- Para Móveis, usar logo de Móveis Rústicos e nome de Móveis.
- Ajustar fallback do `ApprovedQuotationPDF` para não mostrar “Barão Madeiras” quando o documento é de Móveis.
- Manter a lógica de aprovação/conversão em ganho como está; não alterar RPC nem persistência.

4. Corrigir visual da Ordem de Serviço no módulo Produção para Móveis

- Em `WorkOrderDialog`, aplicar branding por empresa:
  - MOVEIS: bordô/azul conforme padrão de Móveis Rústicos, texto “BARÃO DOS MÓVEIS RÚSTICOS” ou “MÓVEIS”, e não “MADEREIRA”.
  - MADEIRAS: manter verde e textos atuais.
- Ajustar o PDF da Ordem de Serviço para Móveis, removendo “MADEREIRA” e cores verdes quando a OS pertencer a Móveis.
- Ajustar seções visuais do modal da OS que hoje estão fixas em verde.
- Não alterar a geração da OS no banco/RPC; somente apresentação e PDF.

5. Verificações finais sem tocar no banco

- Conferir que o preview do orçamento de Móveis não chama mais o gerador de Madeiras.
- Conferir que o PDF baixado/gerado para Móveis mantém o layout correto do print 2.
- Conferir que o fluxo de Madeiras continua apontando para o PDF verde de Madeiras.
- Conferir que não há alteração em Móveis no banco, views, RPC, RLS ou migrations.

Arquivos previstos para ajuste

- `src/modules/comercial/vendas/_base/components/SalesWizard/GenericSalesWizard.tsx`
- `src/modules/comercial/vendas/_base/components/steps/GenericReviewStep.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/ApprovedQuotationPDF.tsx`
- `src/modules/operacional/producao/nicho/madereira/components/WorkOrderDialog.tsx`

Restrições respeitadas

- Não alterar banco.
- Não alterar RPC.
- Não alterar views.
- Não alterar RLS.
- Não alterar Móveis em regras de negócio congeladas; a intervenção será somente correção de branding/apresentação do fluxo já existente.
- Não unificar Madeiras e Móveis em lógica de negócio; apenas aplicar ramificação visual correta por empresa/nicho.
- Manter Madeiras verde e Móveis com identidade de Móveis Rústicos.
- Não alterar nada em barao das madeiras.