

## Correção cirúrgica — exibição do Catálogo (MOVEIS + MADEIRAS)

### Diagnóstico confirmado

A view `vw_mod_stock_catalog_items` retorna IDs e nomes snake_case:
- `category_id` (uuid) — **não** `category_name`
- `base_material_id` (uuid) — **não** `material`
- `sale_price` / `cost_price` — **não** `sellPrice` / `costPrice`
- `effective_stock_quantity` / `stock_quantity` — **não** `current_quantity`
- `species_id` (uuid) — **não** `essence_name`

Já o `CatalogList.tsx` lê `product.category_name`, `product.material`, `product.sellPrice`, `product.costPrice`, `product.current_quantity`, `product.essence_name`. Por isso toda coluna renderiza "-" mesmo com o produto presente no banco. **A persistência está correta; só falta camada de adaptação.**

### Escopo aprovado (só o que foi autorizado)

1. **Etapa 1** já concluída (leitura) — mapeamento documentado acima.
2. **Etapa 2 — Opção 2a (100% frontend):** normalizar os itens da view no `useCatalogItems` antes de devolver ao componente.
3. **Etapa 3:** tornar a invalidação/refetch do React Query determinística.

**Não entra agora:** alterar a view `vw_mod_stock_catalog_items`, PDF, logística, orçamento, B4.

### Implementação

#### 1. Lookups de apoio — `useCatalogItems.ts`
Adicionar duas queries pequenas em paralelo (mesmo hook) e mapas de `id → name`:
- `mod_stock.categories` (id, name, parent_id) → monta `category_name` em formato "Pai > Filho" para compatibilidade com o render atual de categoria que faz `split(' > ')`.
- `mod_stock.materials` (id, name) → `material`.
- Opcional, só se já existir hook: `useBaseMaterialId` inverso não serve; vamos fazer query direta.
- Espécies: se `species_id` não-nulo, fazer lookup em `mod_stock.wood_species` (ou tabela equivalente já usada no wizard) — se a tabela/nome variar, manter `essence_name` vazio como hoje (comportamento não regride).

#### 2. Adaptador de item (dentro do `queryFn` do `useCatalogItems`)
Para cada item da view, devolver objeto enriquecido:
```
{
  ...raw,
  category_name: catMap.get(raw.category_id) ?? undefined,
  material:      matMap.get(raw.base_material_id) ?? undefined,
  essence_name:  speciesMap.get(raw.species_id) ?? undefined,
  sellPrice:     raw.sale_price,
  costPrice:     raw.cost_price,
  current_quantity: raw.effective_stock_quantity ?? raw.stock_quantity ?? 0,
  unit_of_measure: raw.commercial_unit ?? raw.uom_code ?? raw.uom,
}
```
Zero alteração em `CatalogList.tsx`. Zero alteração na view. Funciona idêntico para MOVEIS e MADEIRAS (ambos consomem o mesmo hook).

#### 3. Refetch determinístico — `useProductMutation.ts` (linhas 70-76)
Trocar:
```
queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
if (onClose) onClose();
```
por (onSuccess async):
```
await queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
await queryClient.refetchQueries({ queryKey: ['catalog-items'], type: 'active' });
if (onClose) onClose();
```
Garante que a grade exibe o dado novo antes do modal fechar, eliminando o sintoma de "não persistiu".

### Arquivos tocados (somente estes)

| Arquivo | Mudança |
|---|---|
| `src/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems.ts` | adiciona lookup maps + adapter |
| `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts` | await invalidate + refetch |

**Não** vamos tocar em: `CatalogList.tsx`, `column-defaults.ts`, `StockRepository.ts`, view SQL, `Catalogo.tsx`.

### Riscos

- **MADEIRAS:** ZERO — o adapter é aditivo. Campos que já vinham por outro caminho (ex.: `essence_name` do wizard) permanecem; só preenchemos fallback quando estavam vazios.
- **Performance:** 2 queries extras (`categories`, `materials`) cacheadas com `staleTime: Infinity` (mudam raramente). Impacto irrisório.
- **Refetch awaited:** único efeito observável é o modal fechar ~100-300ms depois; comportamento mais previsível.

### Validação obrigatória

1. **MOVEIS** — editar ADEGA PATINADA, trocar venda para 1500, salvar.
   - Grade atualiza sem F5.
   - Colunas CATEGORIA / MATERIAL / CUSTO / VENDA / ESTOQUE preenchidas.
2. **MOVEIS** — criar produto novo com categoria + material + custo + venda.
   - Aparece com todas as colunas preenchidas.
3. **MADEIRAS** — abrir `/produtos/catalogo/produtos`, validar produto com essência + calibre + DOF, conferir que nada regrediu nas colunas Essência, Dimensões, Estoque.

### Entrega esperada ao final

- Diff dos 2 arquivos.
- Print/relato das 3 validações.
- Confirmação de não-regressão MADEIRAS.

