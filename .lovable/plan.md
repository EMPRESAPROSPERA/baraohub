

## Fix cirúrgico — Erro "Could not find the table 'public.mod_stock.catalog_items'" ao salvar produto

### Causa raiz confirmada

No PostgREST/Supabase, `.from('mod_stock.catalog_items')` **não** seleciona a tabela `catalog_items` no schema `mod_stock` — o PostgREST trata a string inteira como **nome literal de tabela no schema `public`**. Por isso o erro:

> Could not find the table **'public.mod_stock.catalog_items'** in the schema cache

A forma correta, já adotada em ~50 arquivos do projeto (ex.: `useImportedLeadsToNegocios.ts`, `Configuracoes.tsx`, `LogicBuilderPage.tsx`), é:

```ts
supabase.schema('mod_stock').from('catalog_items')
```

O fluxo de salvar/editar produto cai no fallback Supabase (`HAS_BACKEND=false`) do `StockRepository.upsertProduct`, que está usando o formato errado.

### Caminho de execução (auditado)

`Catalogo.tsx` → `ProductHostForm` (mutation) → `useProductMutation` → `stockRepository.upsertProduct(...)` → branch fallback Supabase (linhas 141–157 de `StockRepository.ts`) → `.from('mod_stock.catalog_items')` ❌

### Arquivos a corrigir (3, mudanças mínimas)

**1. `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`**

Linhas 141–157 — branch fallback do `upsertProduct`:

```ts
// Antes
const { data, error } = await supabase
  .from('mod_stock.catalog_items')
  .update(payload)...

const { data, error } = await supabase
  .from('mod_stock.catalog_items')
  .insert(payload)...

// Depois
const { data, error } = await supabase
  .schema('mod_stock')
  .from('catalog_items')
  .update(payload)...

const { data, error } = await supabase
  .schema('mod_stock')
  .from('catalog_items')
  .insert(payload)...
```

**2. `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`**

Mesmo bug em 3 chamadas DML (linhas 227, 230, 275). Trocar a constante e os usos:

```ts
// Antes
const CATALOG_ITEMS_TABLE = 'mod_stock.catalog_items';
...
supabase.from(CATALOG_ITEMS_TABLE).update(...)
supabase.from(CATALOG_ITEMS_TABLE).insert(...)
supabase.from(CATALOG_ITEMS_TABLE)...

// Depois
const catalogItems = () => supabase.schema('mod_stock').from('catalog_items');
...
catalogItems().update(...)
catalogItems().insert(...)
catalogItems()...
```

Incluído porque está no mesmo módulo de Produtos (importação em massa) e gera exatamente o mesmo erro — fix coerente e cirúrgico.

**3. `src/core/utils/supabase-tables.ts`** (linha 166)

Atualizar o comentário/valor da constante `CATALOG_ITEMS_PHYSICAL` para refletir que o acesso correto é via `.schema('mod_stock').from('catalog_items')`. Não há outros consumidores dessa constante para DML; vou apenas comentar o uso correto para evitar reincidência:

```ts
// Acessar via supabase.schema('mod_stock').from('catalog_items')
CATALOG_ITEMS_PHYSICAL: 'catalog_items',
```

### Fora de escopo (não tocar)

- Leituras via view `vw_mod_stock_catalog_items` (continuam corretas — view pública).
- `scripts/audit_dof.ts` (script externo, mesmo bug mas fora do menu Produtos).
- Estoque, comercial, PDF, orçamentos.
- Qualquer refactor de schema ou trigger.

### Validação obrigatória

1. Em `/produtos/catalogo/produtos`, abrir um produto existente.
2. Editar **nome**, **preço** e **unidade** → Salvar → toast "Produto salvo com sucesso".
3. Reabrir o mesmo produto → confirmar persistência das 3 alterações.
4. Confirmar no console que **não aparece** mais "Could not find the table 'public.mod_stock.catalog_items'".

### Entrega esperada após execução

| Item | Onde |
|---|---|
| Arquivo do erro | `StockRepository.ts` (linhas 141–157) + `useProductBulkImport.ts` (linhas 7, 227, 230, 275) |
| Padrão correto | `supabase.schema('mod_stock').from('catalog_items')` |
| Resultado do teste | Print/confirmação do save persistido |

