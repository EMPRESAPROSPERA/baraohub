

## Correção cirúrgica do erro `'dimensions' column not found` no save de produto

### Causa raiz confirmada

`UnitaryInputWidget.tsx` (passo "Atributos" do wizard, usado no MOVEIS) grava no estado do produto 6 campos descritivos de UI que não existem em `mod_stock.catalog_items`:

| Campo gravado pelo widget | Existe na tabela física? |
|---|---|
| `furniture_type` | ❌ |
| `finish` | ❌ |
| `dimensions` | ❌ ← **erro atual** |
| `doors` | ❌ |
| `accessories` | ❌ |
| `weight_kg` | ❌ (já blindado em VIRTUAL_FIELDS) |

`useProductMutation.ts` hoje só remove `weight_kg`. Os outros 5 vazam para o `update`/`insert` da `catalog_items`. Qualquer campo preenchido pelo usuário dispara `Could not find the '<campo>' column of 'catalog_items'`.

Esse mesmo bloco de campos é exatamente o que a auditoria P1 prevê migrar para a coluna `furniture_specs JSONB`. Como P1 não está aprovado agora, a correção desta rodada é **estabilizar o save** removendo esses campos do payload físico.

### Escopo (mínimo, cirúrgico)

#### 1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`

Adicionar à constante `VIRTUAL_FIELDS` os 5 campos do widget unitário/móvel que faltam:

- `furniture_type`
- `finish`
- `dimensions`
- `doors`
- `accessories`

Comentário inline indicando: "campos descritivos de móvel, hoje sem coluna física; serão movidos para `furniture_specs` (JSONB) quando P1 for aprovado".

Resultado: o save deixa de quebrar, independentemente de quais desses campos o usuário preencher. Os valores **não são persistidos** (mesmo comportamento que já acontece hoje com `weight_kg`, `material`, `thickness` etc.). Sem alteração de banco.

#### 2. Nada além disso

- Não tocar em `StockRepository.ts`
- Não tocar em `UnitaryInputWidget.tsx` (não escondemos o widget agora — só impedimos que ele quebre o save)
- Não tocar em MADEIRAS
- Não criar coluna `furniture_specs`
- Não tocar em wizard, steps ou layout
- Não tocar em orçamento/PDF/normalizador (já estabilizados na rodada anterior)

### Aviso explícito sobre limitação aceita nesta rodada

Os campos preenchidos no widget "Detalhes do Produto (Unitário/Móvel)" — Tipo de Móvel, Acabamento, Dimensões Gerais, Portas, Acessórios — **continuarão não sendo persistidos no banco** após esta correção. Eles estão na UI hoje sem destino físico. A persistência real desses dados só será resolvida quando o P1 da auditoria for aprovado (criação da coluna `furniture_specs JSONB` em `mod_stock.catalog_items` e em `mod_crm.mod_crm_quote_items`).

Esta correção é exclusivamente para **destravar o save** que está quebrado em produção/preview.

### Arquivos alterados

1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts` (adicionar 5 entradas em `VIRTUAL_FIELDS`)

### Validação

1. Em `/produtos/catalogo`, editar um produto.
2. No passo "Atributos" do wizard MOVEIS, preencher "Dimensões Gerais" com `220x240x60`.
3. Avançar até "Dados Fiscais" e clicar em Salvar.
4. Confirmar:
   - toast de sucesso
   - sem erro `Could not find the 'dimensions' column`
   - reabrir o produto: `name`, `cost_price`, `sale_price`, `uom_code`, `min_stock` continuam persistidos
5. Smoke MADEIRAS: editar um produto de madeira, alterar preço, salvar — sem regressão.

### Risco

Mínimo. Apenas amplia uma lista de exclusão já existente. Não muda comportamento de MADEIRAS nem de qualquer outro fluxo.

### Próximo passo recomendado (não executar agora)

Aprovar P1 da auditoria para criar `furniture_specs JSONB` e finalmente persistir os campos do widget de móvel — hoje eles existem só na UI.

