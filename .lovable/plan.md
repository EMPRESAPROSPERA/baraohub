
Corrigir cirurgicamente o erro persistente de salvamento do produto no menu Produtos, sem mexer em banco, triggers, estoque, comercial ou PDF.

### Causa raiz confirmada

O erro atual não é mais o path do schema. Esse ponto já está corrigido em `StockRepository.ts` com:

```ts
supabase.schema('mod_stock').from('catalog_items')
```

O erro que continua é este:

```text
Could not find the 'category_id' column of 'catalog_items' in the schema cache
```

A auditoria do fluxo mostrou que o problema agora é outro:

- `category_id` continua entrando no payload final de edição.
- esse payload vai para o fallback Supabase em `StockRepository.upsertProduct(...)`
- o fallback escreve na tabela física `mod_stock.catalog_items`
- `category_id` existe na view `vw_mod_stock_catalog_items`, mas não na tabela física `mod_stock.catalog_items`
- por isso o PostgREST rejeita o update

### Fluxo auditado

```text
/produtos/catalogo
→ Catalogo.tsx
→ GenericProductWizard
→ IdentificationStep / steps do wizard
→ useProductMutation.ts
→ stockRepository.upsertProduct(...)
→ supabase.schema('mod_stock').from('catalog_items').update(...)
```

### Onde o erro nasce

#### 1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
O hook remove vários campos virtuais, mas não remove `category_id`.

Hoje ele faz:

```ts
const {
  id,
  categoryIds,
  ...
  ...rest
} = data;

const payload = {
  ...rest,
  categories: categoryIds || [],
  ...
};
```

Como `category_id` não é retirado do `data`, ele fica dentro de `rest` e segue para o repository.

#### 2. `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
O repository já separa `categories` para sincronizar `item_categories`, mas ainda não protege contra `category_id` no payload físico.

Hoje o fallback faz, na prática:

```ts
const { categories, ...catalogPayload } = payload;
```

Se `payload.category_id` vier preenchido, ele continua dentro de `catalogPayload` e quebra no `update()` da tabela física.

### Correção cirúrgica a aplicar

#### Arquivo 1 — `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
Remover `category_id` do payload antes de montar `rest`, no mesmo padrão dos outros campos virtuais/read-only.

Ajuste planejado:
- incluir `category_id` no destructuring de exclusão
- manter `categories: categoryIds || []` como canal oficial de categorias
- não mudar o contrato do backend NestJS

Exemplo do alvo:
```ts
const {
  id,
  categoryIds,
  category_id,
  ...
  ...rest
} = data;
```

#### Arquivo 2 — `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
Blindar o fallback Supabase para nunca enviar `category_id` à tabela física, mesmo que outro fluxo volte a repassá-lo no futuro.

Ajuste planejado:
```ts
const {
  categories,
  category_id,
  ...catalogPayload
} = payload as Record<string, unknown> & {
  categories?: unknown;
  category_id?: unknown;
};
```

Resultado:
- `catalogPayload` vai somente para `mod_stock.catalog_items`
- `categories` continua sincronizando `mod_stock.item_categories`
- `category_id` deixa de poluir o DML físico

### Confirmação do padrão correto no módulo de produtos

#### Já correto
- `StockRepository.ts`
  - `insert/update`: `supabase.schema('mod_stock').from('catalog_items')`
- `useProductBulkImport.ts`
  - helper com `supabase.schema('mod_stock').from('catalog_items')`

#### Ainda precisa ajuste
- `Catalogo.tsx`
  - `delete/update is_active` ainda usa:
    ```ts
    supabase.from(TABLES.CATALOG_ITEMS_PHYSICAL)
    ```
  - como `CATALOG_ITEMS_PHYSICAL` vale `'catalog_items'`, isso cai implicitamente no schema `public`
  - não é o erro atual de salvar edição, mas o padrão não está consistente para delete/soft delete

Como seu escopo é exclusivo no erro de salvar produto, a implementação deve:
- corrigir agora apenas o fluxo de edição/salvamento
- registrar que `delete` do catálogo continua inconsistente e pode ser tratado depois, se você pedir

### Escopo exato da implementação

Será alterado somente:
1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
2. `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`

Não será alterado:
- banco
- triggers
- views
- PDF
- comercial
- logística
- dashboard
- refactor amplo do catálogo

### Validação obrigatória após implementar

1. Abrir um produto existente em `/produtos/catalogo`
2. Editar pelo menos:
   - nome
   - preço
   - unidade
3. Salvar
4. Confirmar:
   - não aparece mais o erro `Could not find the 'category_id' column of 'catalog_items'`
   - toast de sucesso aparece
   - update persiste no banco
5. Reabrir o mesmo produto
6. Confirmar que os dados ficaram salvos
7. Validar também com categoria preenchida para garantir que:
   - `catalog_items` salva sem `category_id`
   - `item_categories` continua sincronizada pelo array `categories`

### Entrega esperada após execução

- arquivo exato onde o erro persistia:
  - `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`
  - `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`
- correção aplicada:
  - exclusão de `category_id` do payload físico
  - manutenção do vínculo de categorias via `categories` + `item_categories`
- padrão correto de acesso ao schema `mod_stock`:
  - `supabase.schema('mod_stock').from('catalog_items')`
- resultado do teste de edição/salvamento:
  - persistência confirmada após reabrir o produto
