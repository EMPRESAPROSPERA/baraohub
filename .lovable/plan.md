
Adicionar coluna **MEDIDA** no PDF de orçamento do Barão dos Móveis Rústicos.

## Análise

O `QuotationPDFGenerator.tsx` (Móveis) hoje tem 5 colunas: Item | Referência | Descrição | Qtde | Valor Unitário. Preciso inserir **MEDIDA** entre Descrição e Qtde, mantendo fidelidade ao layout TKL.

A medida (largura × altura × profundidade) já está concatenada no campo `description` no momento da importação (`useProductBulkImport.ts` → "Medida: ... | Material: ... | Fornecedor: ..."). Para a coluna dedicada, vou:

1. Extrair via regex `Medida:\s*([^|]+)` do `description` quando o item não tiver campo dedicado.
2. Adicionar campo opcional `measurement?: string` no tipo `QuoteItem` para permitir passar explicitamente.
3. Limpar o `description` exibido removendo o trecho "Medida: ..." para não duplicar.

## Mudanças (1 arquivo)

**`src/modules/comercial/vendas/nicho/madereira/components/QuotationPDFGenerator.tsx`**

- Adicionar `measurement?: string` ao tipo `QuoteItem`.
- Recalcular larguras das 6 colunas (proporção sugerida): Item 6% | Referência 18% | Descrição 32% | Medida 14% | Qtde 10% | Valor Unitário 20%.
- Atualizar header da tabela para incluir "MEDIDA" centralizada, mesma tipografia das demais.
- Na renderização de cada linha:
  - Resolver medida: `item.measurement` || regex em `item.description` (`/Medida:\s*([^|]+)/i`) || vazio.
  - Renderizar `description` sem o segmento "Medida: ...|" para evitar redundância.
  - Texto da medida quebrado em linhas se exceder a largura.

## NÃO alterado

- Madeiras (`WoodQuotationPDFGenerator`, verde): intacto.
- Importador, schema, hooks, demais telas: intactos.
- Cores, layout geral, blocos de pagamento/entrega/slogan: preservados.

## Validação

1. `/comercial/orcamentos/lista` (Móveis) → abrir orçamento → "PDF / Baixar".
2. Conferir 6 colunas, com MEDIDA preenchida nos itens importados via planilha.
3. Itens sem medida → célula em branco sem quebrar layout.

## Risco

Mínimo. Edição isolada em 1 arquivo do nicho Móveis.
