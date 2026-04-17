
Objetivo: corrigir o fluxo de `/comercial/orcamentos/lista` para que os itens do orçamento persistam no formulário/lista de produtos e o PDF oficial continue o mesmo, agora com a coluna MEDIDA preenchida.

## Diagnóstico

Encontrei 2 causas principais:

1. Persistência incompleta dos itens
- `SalesQuotationDialog.tsx` monta itens com campos importantes (`product_code`, `width`, `height`, `length`, `essence`, `category`, `description_manual`).
- Mas `SalesRepository.ts` salva em `mod_crm.mod_crm_quote_items` só o básico (`product_name`, `quantity`, `unit_price`, `description`, etc.).
- Resultado: ao reabrir o orçamento, a lista “Itens cadastrados” perde os dados necessários para reconstruir corretamente os itens no formulário.

2. Coluna MEDIDA já existe no template oficial, mas o payload está incompleto
- `QuotationPDFGenerator.tsx` já desenha a coluna `MEDIDA`.
- O problema é que `QuotationModule.tsx` nem sempre envia os dados certos para ela, e ainda passa `code` em vez de garantir `product_code`.
- Se a medida não foi persistida antes, o PDF fica sem valor nessa coluna.

## Implementação

### 1. Corrigir persistência dos itens no repositório
Arquivo:
- `src/modules/comercial/vendas/shared/repositories/SalesRepository.ts`

Ajustes:
- preservar os metadados dos itens no insert/update, em vez de descartá-los;
- padronizar o salvamento de:
  - `product_code`
  - `measurement`
  - `width`, `height`, `length`
  - `description_manual`
  - demais dados úteis para reidratar o item depois;
- se a tabela não tiver coluna própria para isso, consolidar esses dados no JSON já usado em `description`/`calc_snapshot`, sem mexer no template oficial.

Resultado:
- ao salvar e reabrir, os itens voltam com dados suficientes para preencher a lista/formulário.

### 2. Reidratar corretamente os itens ao editar/visualizar
Arquivos:
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/SalesQuotationDialog.tsx`

Ajustes:
- fortalecer `normalizeQuoteItem()` para reconstruir medida e descrição técnica a partir do payload salvo;
- no `initialData` do formulário, remapear `quote_items` preservando também:
  - `product_code`
  - `measurement`
  - `width`, `height`, `length`
  - `description_manual`
  - `unit`
- garantir que a lista “Lista de Produtos / Itens cadastrados” seja alimentada com os itens reidratados, não só com nome/preço/total.

Resultado:
- o orçamento volta preenchido no formulário com os itens realmente cadastrados.

### 3. Preencher a coluna MEDIDA no PDF oficial sem trocar o template
Arquivos:
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationModule.tsx`
- `src/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator.tsx` (somente se precisar ajuste mínimo de leitura, não de layout)

Ajustes:
- manter o template oficial atual;
- enviar `measurement` corretamente no payload do PDF;
- garantir fallback coerente:
  - `measurement`
  - ou composição de `width x height x length`
- alinhar também o código do item para usar `product_code` no campo `code`.

Resultado:
- mesmo template oficial, agora com a coluna MEDIDA preenchida.

## Escopo preservado
- Não trocar o layout oficial.
- Não mexer no template verde de Madeiras.
- Não fazer refatoração global.
- Correção cirúrgica só no fluxo de Móveis em `/comercial/orcamentos/lista`.

## Validação
1. Criar/editar um orçamento com itens e medida.
2. Salvar como rascunho e reabrir.
3. Confirmar que “Itens cadastrados” continua com os produtos preenchidos.
4. Confirmar que o formulário de edição traz os itens já cadastrados.
5. Gerar PDF e verificar a coluna MEDIDA preenchida no template oficial.
6. Testar visualização, download e impressão usando o mesmo template.

## Risco
Baixo a médio.
O maior cuidado é manter compatibilidade com itens antigos que já foram salvos sem metadados completos; para esses casos, a correção deve usar fallback de reconstrução sem quebrar os novos orçamentos.
