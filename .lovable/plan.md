
# Plano: Recriar Template PDF Idêntico ao Modelo - Barão das Madeiras

## Objetivo
Reescrever o `WoodQuotationPDFGenerator.tsx` para gerar um PDF **idêntico** ao template enviado, com dados dinâmicos do orçamento. Somente para Barão das Madeiras.

## Layout do Template (conforme PDF enviado)

```text
┌─────────────────────────────────────────────────┐
│  [LOGO]   BARÃO DAS MADEIRAS                    │
│           Av. Comendador Pereira Inácio, 2240    │
│           CNPJ: 00.661.616/0001-03               │
│           (15) 3233-2934 / (15) 99856-4609       │
├─────────────────────────────────────────────────┤
│ NOME: {{customer_name}}     FONE: {{phone}}      │
│ ENDERECO: {{address}}       CEP: {{cep}}         │
│ BAIRRO: {{bairro}}          CIDADE: {{cidade}}   │
│ REFERENCIA: {{notes}}                            │
├─────────────────────────────────────────────────┤
│ PREVISAO ENTREGA: {{delivery}}  VENDEDOR: {{x}}  │
│ PEDIDO Nº {{number}}        EMITIDO EM: {{date}} │
├─────────────────────────────────────────────────┤
│ CÓDIGO│ITEM│MATERIAL│C│L│A│M³│DOF│UNID│QTD│TOTAL │  ← header verde
│ (dados dinâmicos dos itens)                      │
├─────────────────────────────────────────────────┤
│                         TOTAIS: R$ {{total}}     │
│ Forma de Pagamento: {{payment}}                  │
│ Valido Até: {{valid_until}}                      │
│ Condição/Obs: {{notes}}                          │
└─────────────────────────────────────────────────┘
```

## Ações

### 1. Reescrever `WoodQuotationPDFGenerator.tsx`
- Usar `pdf-lib` (já importado) para gerar o layout idêntico ao template
- **Cabeçalho**: Logo `barao-madeiras-logo.jpg` à esquerda + nome empresa centralizado + endereço/CNPJ/telefones
- **Seção cliente**: Labels em negrito (NOME, ENDERECO, BAIRRO, REFERENCIA) à esquerda + FONE, CEP, CIDADE à direita
- **Seção pedido**: PREVISAO ENTREGA + VENDEDOR(A) à esquerda; PEDIDO Nº + EMITIDO EM à direita
- **Tabela de itens**: Header com fundo verde (#4A7C2E aprox.) e texto branco. Colunas: CÓDIGO, ITEM, MATERIAL (essência), C (comprimento), L (largura), A (altura), M³, DOF, UNIDADE, QUANT., TOTAL
- **Linhas zebradas** para itens
- **Rodapé**: TOTAIS alinhado à direita, Forma de Pagamento, Valido Até, Condição/Obs
- Suporte a **quebra de página** quando muitos itens

### 2. Atualizar interface `WoodQuoteItem` para incluir campos do template
- Garantir que `essence` (material), `width`, `height`, `length`, `dof_number`, `volume_m3` estejam mapeados

### 3. Atualizar `useQuotationPDF.ts` 
- Ajustar o payload de preview para incluir os novos campos (C, L, A, M³, DOF, Material)
- Usar dados da empresa (endereço, CNPJ, telefone) buscados do banco ou hardcoded para Madeiras

### 4. Verificar integração com `GenericReviewStep.tsx`
- O preview step já chama `generatePreviewQuotePDF` (N8N). A geração local via `WoodQuotationPDFGenerator` será a alternativa/fallback com o novo layout

## Dados Empresa (Hardcoded para Madeiras conforme template)
- Nome: BARÃO DAS MADEIRAS
- Endereço: Av. Comendador Pereira Inácio, 2240, Sorocaba - SP
- CNPJ: 00.661.616/0001-03
- Telefone: (15) 3233-2934 / (15) 99856-4609

## Garantias
- **NÃO** alterar `QuotationPDFGenerator.tsx` (Móveis)
- **NÃO** alterar nenhum arquivo do WoodQuotationModule em produção
- Apenas `WoodQuotationPDFGenerator.tsx` e `useQuotationPDF.ts` serão modificados
- Build verificado com `tsc --noEmit`

## Resultado
PDF gerado localmente (sem depender de N8N) com layout pixel-perfect ao modelo enviado, alimentado dinamicamente pelos dados do orçamento.
