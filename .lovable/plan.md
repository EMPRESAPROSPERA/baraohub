

## Correção cirúrgica — Editar Produto não carrega dados no wizard

### Diagnóstico confirmado

Quando o usuário clica em **Editar**, `Catalogo.tsx` (linha 614) chama `stockRepository.getProductById(p.id, effectiveCompanyId)`, que busca da view `vw_mod_stock_catalog_items` e passa o resultado como `initialData` para o `GenericProductWizard`.

O `GenericProductWizard` faz `setFormData(initialData)` (linha 41), e os steps leem direto de `data.<campo>`. Mas a view devolve um shape **incompatível** com o que o wizard espera:

| Wizard espera | View devolve | Resultado |
|---|---|---|
| `data.categoryIds` (array) | `category_id` (uuid singular) | IdentificationStep mostra **nenhuma categoria selecionada** → `useCategoryType([])` cai no fallback GENERAL → esconde campos wood, esconde tudo dependente de categoria |
| `data.sku_readable` | não existe | campo SKU vazio |
| `data.measurements` (array) | não existe (N:N em outra tabela) | MeasurementManager vazio, unidades não aparecem |
| `data.tags` (array) | não existe | tags vazias |
| `data.base_material_id` | `base_material_id` ✓ | OK |
| `data.is_wood`, `cost_price`, `sale_price`, `name`, `sku`, `uom_code`, `ncm`, `min_stock`, `species_id`, `dof_required`, `supplier_code`, `height/width/length/thickness`, `weight_kg`, `volume_l` | todos presentes ✓ | OK |

**Causa raiz:** o `getProductById` devolve o registro raw da view, sem hidratar as relações N:N (`catalog_item_categories`) nem reconstruir os campos virtuais (`categoryIds`, `sku_readable`, `tags`, `measurements`) que o wizard consome.

### Escopo aprovado (cirúrgico)

Tocar **apenas** o `getProductById` no `StockRepository.ts` para devolver o produto **hidratado** com o shape que o wizard espera. Zero alteração no wizard, nos steps, na view ou em qualquer fluxo MADEIRAS/MOVEIS adicional.

### Implementação

Em `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts`, dentro do `getProductById` (linhas 246-261), após o `select` da view, executar 1 query extra para categorias e devolver objeto enriquecido:

```ts
async getProductById(productId: string, companyId: string) {
  if (HAS_BACKEND) { /* mantém igual */ }

  // 1. Produto base (já existe)
  const { data: base, error } = await supabase
    .from('vw_mod_stock_catalog_items')
    .select('*')
    .eq('id', productId)
    .eq('hub_company_id', companyId)
    .single();
  if (error) throw error;
  if (!base) return null;

  // 2. Hidratar N:N de categorias (junction table com RLS já corrigida)
  const { data: catLinks } = await supabase
    .schema('mod_stock')
    .from('catalog_item_categories')
    .select('category_id')
    .eq('catalog_item_id', productId);

  const categoryIds = (catLinks || []).map(r => r.category_id).filter(Boolean);

  // 3. Devolver shape compatível com o wizard
  return {
    ...base,
    categoryIds,                     // array — wizard usa
    categories: categoryIds,         // alias usado pelo upsert no save
    sku_readable: base.sku,          // wizard mostra sku_readable; usa sku como fonte
    tags: [],                        // não temos N:N de tags no go-live; mantém vazio
    measurements: [],                // será re-derivado pelo IdentificationStep via categoryContext
  };
}
```

**Por que não buscar `tags`/`measurements` agora:**
- `tags` em produto não tem tabela N:N ativa no go-live — manter `[]` evita erro e o usuário pode re-adicionar se quiser.
- `measurements` é re-derivado automaticamente pelo `useEffect` da IdentificationStep (linhas 245-304) quando o `categoryContext` carrega — basta ter `categoryIds` correto que o resto se monta sozinho.

### Riscos

- **MADEIRAS:** zero. O hook é compartilhado; o produto MADEIRA também ganha `categoryIds` correto e passa a editar com a categoria pré-selecionada (hoje provavelmente também está quebrado em silêncio para produtos com categoria).
- **MOVEIS:** correção direta — categoria pré-selecionada, wizard renderiza campos corretos, ProductType detectado.
- **Save:** `useProductMutation` já lê `formData.categories` no payload (`upsertProduct` linha 143). Como devolvemos `categories: categoryIds`, o re-save preserva a categoria sem perda.
- **Performance:** 1 query extra (`.select('category_id').eq('catalog_item_id', id)`) — irrisório.

### Arquivos tocados

| Arquivo | Mudança |
|---|---|
| `src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts` | hidratar `getProductById` com `categoryIds`, `categories`, `sku_readable`, `tags`, `measurements` |

**Não tocar:** `GenericProductWizard.tsx`, qualquer step, view SQL, `useProductMutation.ts`, `Catalogo.tsx`.

### Validação obrigatória

1. **MOVEIS** — clicar em Editar no produto **ADEGA PATINADA** no `/produtos/catalogo/produtos`:
   - Wizard abre com nome, SKU, preços, categoria (MÓVEIS) e material já preenchidos
   - Step de variações/dimensões aparece conforme o ProductType detectado
2. **MOVEIS** — alterar venda para 1500 e salvar:
   - Sem erro RLS (categoria persiste pelo fix anterior)
   - Grade reflete novo valor sem F5
3. **MADEIRAS** — editar um produto de madeira maciça (ex.: tábua IPÊ):
   - Categoria, espécie, calibre e dimensões preenchidos
   - Salvar sem regressão

### Entrega esperada ao final

- Diff do arquivo único.
- Print/relato das 3 validações.
- Confirmação de não-regressão em MADEIRAS.

