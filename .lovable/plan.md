

## Fix cirúrgico — `Could not find the 'categories' column of 'catalog_items'`

### Causa raiz

`useProductMutation.ts` linha 53 injeta no payload:
```ts
categories: categoryIds || []
```
Esse campo era para o **backend NestJS**, que internamente fazia o split `catalog_items` (tabela principal) + `item_categories` (tabela ponte N:N).

Como o sistema está em fallback Supabase (`HAS_BACKEND=false`), o payload vai **direto** para `supabase.schema('mod_stock').from('catalog_items').update(payload)`. A coluna física `categories` não existe na `catalog_items` (a relação é via tabela ponte `mod_stock.item_categories`), por isso o PostgREST devolve:

> Could not find the **'categories'** column of 'catalog_items' in the schema cache

### Estratégia (mínima, 2 arquivos)

**Decisão**: separar `categories` do payload principal e persistir a relação N:N em paralelo, na própria camada de fallback do `StockRepository.upsertProduct`. O `useProductMutation` continua enviando `categories` (compatível com NestJS quando `HAS_BACKEND=true`), e o repositório decide:

- `HAS_BACKEND=true` → envia `categories` no payload (NestJS trata) — comportamento atual mantido.
- `HAS_BACKEND=false` → **remove** `categories` do payload do `catalog_items` e faz sync separado em `mod_stock.item_categories`.

### Mudanças

**1. `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts` — `upsertProduct` (linhas ~123–157)**

No branch fallback Supabase, antes do insert/update:
```ts
// extrair categorias do payload (não é coluna física)
const { categories, ...catalogPayload } = payload as any;
const categoryIds: string[] = Array.isArray(categories) ? categories.filter(Boolean) : [];
```

Usar `catalogPayload` no `.update()` / `.insert()` existentes (em vez de `payload`).

Após obter o `data` retornado (com `id`):
```ts
const itemId = editingId ?? data.id;
if (itemId) {
  // Sync N:N: apaga vínculos antigos e insere os novos
  await supabase
    .schema('mod_stock')
    .from('item_categories')
    .delete()
    .eq('catalog_item_id', itemId);

  if (categoryIds.length > 0) {
    const rows = categoryIds.map(cid => ({
      catalog_item_id: itemId,
      category_id: cid,
    }));
    const { error: catErr } = await supabase
      .schema('mod_stock')
      .from('item_categories')
      .insert(rows);
    if (catErr) throw catErr;
  }
}
```

Aplicado nas duas ramificações (update e insert).

**2. Nada a mudar em `useProductMutation.ts`** — manter `categories: categoryIds || []` no payload (continua compatível com o backend NestJS, e agora também tratado no fallback).

### Fora de escopo

- Backend NestJS / DTO de products (não tocar — funciona).
- Outras colunas / wizard / steps do produto.
- Estoque, comercial, PDF, orçamentos.
- Nome físico exato da tabela ponte: o type-gen aponta `vw_mod_stock_item_categories` com colunas `catalog_item_id`, `category_id`. A tabela física no schema `mod_stock` é `item_categories`. Caso o nome físico difira, ajustar para o nome real (sem refactor amplo).

### Validação obrigatória

1. Abrir um produto existente em `/produtos/catalogo` → editar nome, preço, unidade **e categoria** → Salvar.
2. Toast "Produto salvo com sucesso" — sem o erro `Could not find the 'categories' column`.
3. Reabrir o produto → confirmar persistência dos 4 campos (incluindo categorias selecionadas).
4. Console limpo (sem erros de schema cache).

### Entrega esperada

| Item | Onde |
|---|---|
| Arquivo do erro | `useProductMutation.ts` linha 53 (payload) + `StockRepository.upsertProduct` (não tratava N:N) |
| Correção | Split do payload no `StockRepository`: `catalog_items` recebe colunas físicas; `item_categories` recebe sync N:N |
| Padrão | `supabase.schema('mod_stock').from('item_categories')` para CRUD da relação |

