
Objetivo: corrigir o fluxo de `/comercial/orcamentos/lista` para que o orçamento de Móveis abra com os dados corretos e a visualização/geração de PDF use sempre o template oficial correto com a coluna MEDIDA.

## Diagnóstico

Encontrei 3 causas prováveis, todas coerentes com o sintoma do print:

1. Persistência dos itens inconsistente
- A listagem e a hidratação leem itens via `vw_mod_crm_quote_items` (`SalesRepository.list/getById`).
- Mas o save/update hoje grava itens em `mod_crm.mod_crm_quote_items`.
- Pela memória do projeto, DML de orçamento deve ir para as tabelas-base corretas de orçamento, com escopo de empresa consistente.
- Isso explica o caso clássico: orçamento aparece na lista, mas `quote_items` volta vazio, badge mostra `0`, modal abre sem produtos e o PDF acusa “este orçamento não possui itens”.

2. Template errado continua sendo aberto por causa de `pdf_url`
- Em `QuotationModule.handleGeneratePDF` e `QuotationViewDialog`, se `quotation.pdf_url` existir, o sistema abre esse arquivo direto.
- Então orçamentos que já ficaram com um PDF legado/salvo continuam mostrando o template antigo, mesmo que o gerador correto já exista no código.

3. Normalização insuficiente dos itens de Móveis
- `normalizeQuoteItem()` preserva alguns campos, mas não reconstrói bem os dados do item a partir do `description` JSON salvo (`furniture_dimensions`, descrição manual etc.).
- Mesmo quando o item existir, a coluna MEDIDA pode ficar vazia ou o conteúdo ficar pobre no modal/PDF.

## Plano de implementação

### 1. Corrigir a persistência dos itens no repositório
Arquivo principal:
- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts`

Ajustes:
- alinhar `create`/`update` para gravar itens na estrutura base correta do módulo de orçamentos, não no caminho atual inconsistente;
- incluir os campos de escopo exigidos no projeto (`hub_company_id` e, se aplicável no fluxo atual, `company_id`) para não quebrar RLS/visibilidade;
- manter o `SELECT` nas views, mas garantir que o que foi salvo realmente reapareça nelas;
- preservar `product_code`, `unit`, `description` e demais dados usados pelo PDF.

Resultado esperado:
- novo orçamento salvo volta com itens na listagem e no modal de visualização.

### 2. Melhorar a hidratação/normalização dos itens de Móveis
Arquivo principal:
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`

Ajustes:
- expandir `normalizeQuoteItem()` para interpretar o JSON de `description`;
- derivar `measurement` a partir de `furniture_dimensions` e/ou largura/altura/profundidade quando disponíveis;
- enriquecer `description` para o visualizador e PDF sem perder compatibilidade com os itens já existentes;
- manter o merge de hidratação já feito, preservando itens locais se o fetch detalhado vier incompleto.

Resultado esperado:
- badge de itens, tabela “Lista de Produtos” e payload do PDF passam a usar os dados reais do orçamento.

### 3. Forçar o template oficial correto no fluxo de visualização PDF de Móveis
Arquivos:
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationViewDialog.tsx`

Ajustes:
- para orçamentos de Móveis, não confiar cegamente em `pdf_url` legado;
- preview, download e impressão devem priorizar `generateQuotationPDF` (template oficial que você aprovou com MEDIDA);
- usar `pdf_url` apenas se ele for compatível com o fluxo atual, ou ignorá-lo no nicho Móveis para evitar abrir PDF antigo errado;
- garantir que o mesmo template seja usado em:
  - botão “Gerar PDF”
  - botão “Imprimir”
  - aba “Visualização PDF”

Resultado esperado:
- o modal e os botões sempre mostram o template correto, sem cair no PDF antigo salvo.

## Detalhes técnicos importantes
- Escopo restrito ao fluxo de Móveis em `/comercial/orcamentos/lista`.
- Não vou mexer no template verde de Madeiras.
- Não vou fazer refatoração global do módulo.
- O foco é:
  1. itens persistirem e reaparecerem;
  2. dados do orçamento abrirem no modal;
  3. PDF usar o template correto unificado.

## Validação
1. Criar um novo orçamento de Móveis com pelo menos 1 item.
2. Voltar para a lista e confirmar que a coluna de itens não mostra `0`.
3. Abrir “Visualizar orçamento” e conferir:
- cliente preenchido;
- tabela de produtos populada;
- total correto.
4. Abrir aba “Visualização PDF” e confirmar:
- template oficial correto;
- coluna MEDIDA preenchida;
- sem abrir template antigo.
5. Testar “Gerar PDF” e “Imprimir”.
6. Confirmar que Madeiras continua intacto.

## Risco
Baixo a médio:
- baixo no visual/template;
- médio apenas no repositório, porque a correção envolve o ponto exato de persistência dos itens e precisa respeitar as regras de DML/base table + company scope já definidas no projeto.
