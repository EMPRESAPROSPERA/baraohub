
Corrigir cirurgicamente o fluxo de edição/salvamento de produto no menu Produtos, atacando a causa real do erro persistente e a lentidão/tela branca associadas ao wizard.

## Diagnóstico confirmado

O erro atual não é mais apenas `category_id`. A vistoria completa mostrou que o wizard está misturando dois contratos de dados no mesmo objeto de edição:

```text
Contrato de leitura/UI (view)
- costPrice
- sellPrice
- minStock
- currentStock
- category_id
- current_quantity
- unit_of_measure

Contrato físico/DML (tabela mod_stock.catalog_items)
- cost_price / sale_price
- min_stock ou min_stock_quantity (confirmar no ponto já usado pelo módulo)
- stock_quantity/current_stock apenas se permitido pelo fluxo
- uom_code
- sem category_id
- sem fields camelCase de UI
- sem campos derivados/virtuais da view
```

### Causa raiz principal
`PricingStep.tsx` grava no estado do wizard estes campos camelCase:

- `costPrice`
- `sellPrice`
- `minStock`
- `currentStock`

Depois:

```text
GenericProductWizard
→ useProductMutation
→ StockRepository.upsertProduct
→ supabase.schema('mod_stock').from('catalog_items').update(...)
```

Como `useProductMutation.ts` hoje apenas remove alguns campos virtuais, esses aliases camelCase continuam indo para o payload físico. O log já confirmou isso:

```json
{
  "costPrice": 680,
  "sellPrice": 1430,
  "minStock": 1,
  "currentStock": 1,
  "categories": [...]
}
```

Por isso o PostgREST responde:

```text
Could not find the 'costPrice' column of 'catalog_items' in the schema cache
```

## Achados adicionais que explicam instabilidade/lentidão

### 1. Duplicidade de modelo no wizard
O editor usa ao mesmo tempo:
- campos da view/listagem
- campos do banco
- aliases legados
- campos derivados do frontend

Isso torna o payload frágil e reintroduz erros a cada etapa.

### 2. `useProductVariations.ts` está quebrado no frontend
O arquivo chama `api.get(...)`, `api.post(...)`, `api.patch(...)`, `api.delete(...)` sem importar `api` nem respeitar `HAS_BACKEND`.

Resultado já visto no console:
```text
ReferenceError: api is not defined
```

Isso não é o erro do save em si, mas polui a abertura do produto, piora desempenho e pode contribuir para tela branca/percepção de travamento ao editar.

### 3. `Catalogo.tsx` ainda está inconsistente para delete/update is_active
O save principal usa `schema('mod_stock').from('catalog_items')`, mas delete/soft delete ainda usa:

```ts
supabase.from(TABLES.CATALOG_ITEMS_PHYSICAL)
```

Isso não será o foco desta correção, mas precisa ficar registrado como inconsistência do módulo.

## Implementação proposta

### Etapa 1 — Normalizar o payload de edição antes do save
Arquivo:
- `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`

Aplicar uma sanitização/normalização explícita do objeto do wizard antes de chamar o repository.

#### O que o hook deve fazer
1. Remover campos somente de leitura, virtuais, relacionais e duplicados.
2. Converter aliases camelCase do wizard para os nomes persistíveis.
3. Garantir que apenas um contrato saia do hook.

#### Campos que devem ser excluídos do payload físico
- `category_id`
- `categoryIds` (será convertido para `categories`)
- `costPrice`
- `sellPrice`
- `minStock`
- `currentStock`
- `current_quantity`
- `effective_stock_quantity`
- `dimension_stock_sum`
- `has_stock_ordering`
- `sku_readable`
- `sku_hash`
- `commercial_unit`
- `created_at`
- `updated_at`
- `stock_quantity` se vier apenas como valor de leitura/espelho
- `species_catalog`
- `stock_balances`
- `units`
- `catalog_fiscal_data`
- `item_tags`
- `item_categories`
- `inventory_type` se a tabela física não aceitar esse formato atual do wizard
- qualquer outro campo derivado claramente vindo da view

#### Mapeamentos obrigatórios no hook
- `costPrice` → `cost_price`
- `sellPrice` → `sale_price`
- `minStock` → coluna real usada pelo save do catálogo
- `categoryIds` → `categories`
- unidade final → `uom_code`

#### Regra importante
Se existir valor em snake_case e camelCase ao mesmo tempo, o hook deve priorizar o contrato persistível já válido e usar o alias camelCase apenas como fallback.

### Etapa 2 — Blindar o repository contra qualquer campo não físico
Arquivo:
- `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`

Hoje ele só separa `categories` e `category_id`. A blindagem precisa ser ampliada.

#### O que mudar
Antes de `.insert()`/`.update()` em `mod_stock.catalog_items`, remover também:
- `costPrice`
- `sellPrice`
- `minStock`
- `currentStock`
- `categories`
- `category_id`
- `categoryIds`
- campos de UI/derivados que não pertencem à tabela física

#### Objetivo
Mesmo que outro fluxo volte a mandar aliases de UI no futuro, o repository impede que eles cheguem ao DML físico.

### Etapa 3 — Ajustar a origem dos campos no wizard para reduzir recontaminação
Arquivo:
- `src/modules/operacional/catalogo/nicho/madereira/components/steps/PricingStep.tsx`

Hoje o step grava apenas camelCase. O ideal é alinhar o step ao contrato persistível usado pelo módulo.

#### Ajuste proposto
Fazer o step trabalhar com fallback de leitura, mas gravar no formato oficial:
- ler `data.cost_price ?? data.costPrice`
- ler `data.sale_price ?? data.sellPrice`
- ler `data.min_stock ?? data.minStock`
- decidir se `currentStock` deve realmente ser editável nesse fluxo ou se é só informativo

#### Decisão funcional importante
Para produtos não-madeira, o campo “Estoque Atual (Inicial)” precisa ser revisto:
- se isso não é coluna física do produto, ele não deve ir no update do catálogo
- se é apenas um dado operacional inicial, deve ser tratado fora do update principal
- se o módulo atual não suporta persisti-lo corretamente no mesmo save, ele deve ser removido do payload final agora para estabilizar a edição

### Etapa 4 — Corrigir o erro paralelo de variações que degrada a experiência
Arquivo:
- `src/modules/operacional/catalogo/nicho/madereira/hooks/useProductVariations.ts`

#### Problema confirmado
O hook usa `api` sem import e sem fallback, gerando:
```text
ReferenceError: api is not defined
```

#### Correção planejada
- importar `api` e `HAS_BACKEND` de `@/services/api`
- quando `HAS_BACKEND=false`, usar fallback Supabase ou retornar com segurança
- impedir que a abertura do wizard gere exceção em cascata

Isso não mexe em estoque/comercial/PDF; é uma estabilização local do fluxo de edição.

## Escopo exato

### Arquivos a alterar
1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
2. `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
3. `src/modules/operacional/catalogo/nicho/madereira/components/steps/PricingStep.tsx`
4. `src/modules/operacional/catalogo/nicho/madereira/hooks/useProductVariations.ts`

### Arquivos apenas auditados, sem mexer agora
- `src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx`

### Não será alterado
- banco
- migrations
- triggers
- views
- estoque fora do fluxo do wizard
- comercial
- PDF
- refactor amplo do catálogo

## Resultado esperado após implementação

### Save
O payload final enviado para:
```ts
supabase.schema('mod_stock').from('catalog_items')
```
não conterá mais:
- `costPrice`
- `sellPrice`
- `minStock`
- `currentStock`
- `category_id`
- `categories`

A relação N:N continuará sincronizada separadamente por `item_categories`.

### UX
- o produto abrirá com menos erros no console
- o wizard deixará de disparar exceções de `api is not defined`
- a percepção de lentidão/tela branca deve reduzir no fluxo de edição

## Validação obrigatória

1. Abrir um produto existente em `/produtos/catalogo`
2. Editar pelo menos:
   - nome
   - preço de custo
   - preço de venda
   - unidade
3. Salvar
4. Confirmar:
   - não aparece mais `Could not find the 'costPrice' column of 'catalog_items'`
   - não aparece mais `category_id` nem `categories` no payload físico
   - toast de sucesso aparece
5. Reabrir o mesmo produto
6. Confirmar persistência dos dados
7. Validar console:
   - sem `api is not defined` ao abrir/editar
8. Testar ponta a ponta com categoria preenchida para garantir:
   - `catalog_items` recebe apenas colunas físicas
   - `item_categories` continua sincronizada corretamente

## Entrega esperada

- erro principal corrigido na origem do payload e no repository
- wizard menos sujeito a campos duplicados
- padrão correto preservado:
  ```ts
  supabase.schema('mod_stock').from('catalog_items')
  ```
- confirmação do teste de edição/salvamento com persistência real após reabrir o produto
