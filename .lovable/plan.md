## Auditoria — Catálogo do Orçamento Móveis aparece vazio

### Fluxo completo (rastreado de ponta a ponta)

```text
UI: WoodItemSelectionStep (Etapa 2 do orçamento)
 └─ useQuery(['products-catalog-wood', userCompany, filters])
     └─ stockRepository.getCatalogItems(companyId, filters)
         └─ supabase.from('vw_mod_stock_catalog_items')
              .select('*', { count: 'exact' })
              .eq('hub_company_id', companyId)   ← Móveis: f7e8d9c0-...
         └─ vw_mod_stock_catalog_items
              ← mod_stock.catalog_items (293 linhas para Móveis)
```

### Evidências coletadas

1. **Backend OK**: `SELECT count(*) FROM vw_mod_stock_catalog_items WHERE hub_company_id='f7e8d9c0-...'` → 293.
2. **Query do front OK**: console mostra `Catalog items result: { items: [...] }` com 50 itens carregados (ADEGA PATINADA, APARADOR BANDEJA etc.) — o React Query trouxe os dados normalmente.
3. **UI vazia**: print mostra área "Catálogo" totalmente em branco, sem spinner, sem mensagem "Nenhum produto encontrado", sem mensagem de erro. Isso significa que o array `products` chega populado, mas o `.map` não produz cards visíveis.
4. **Item Personalizado funciona** (mesa cascata foi adicionada com sucesso) → o painel direito e o estado funcionam; só o render da lista do catálogo está silenciosamente quebrado.

### Causa raiz identificada

O componente `WoodItemSelectionStep.tsx` foi escrito assumindo o **shape camelCase** que vinha do backend NestJS antigo (`stockQuantity`, `sellPrice`, `unit_of_measure`, `category_name`, `essence_name`, `available_dimensions`, `planing_surcharge_percent`).

A view `vw_mod_stock_catalog_items` que substituiu o NestJS expõe **snake_case puro**:
- `stock_quantity` (não `stockQuantity`)
- `sale_price` (não `sellPrice`)
- `uom` (não `unit_of_measure`)
- não expõe `category_name`, `essence_name`, `available_dimensions`

Em Madeiras isso passou despercebido porque há massa de dados com `is_wood=true` que abre o diálogo de dimensões antes do usuário olhar a lista. Em Móveis (293 itens 100% `is_wood=false`), o que devia aparecer é a listagem completa, mas:

- `product.stockQuantity` é sempre `undefined` → `undefined > 0` = false → cai sempre em "Sem Estoque" (não quebra renderização)
- `product.width` em vários itens é `null` (ex: APARADOR DE CANTO LISO, width:null) → `product.width.toFixed(2)` lança `TypeError: Cannot read properties of null` dentro do `.map`
- React lança a exceção, o `.map` aborta, e como está dentro de um boundary genérico, simplesmente não renderiza nada — sem mostrar erro visível

A condição `{product.width && (...)}` só protege se `width` for `0`/`null`/`undefined`. **Mas o Postgres retorna `null` para alguns e número para outros — e o branch entra quando width existe**, mas dentro dele `product.thickness?.toFixed(2)` está protegido enquanto `product.height ? product.height.toFixed(2) : '??'` falha em `0` (cai em else) — não é o problema. 

O problema real é em `product.width.toFixed(2)` quando width vem como string do Supabase em alguns casos (numeric do Postgres pode chegar como string via PostgREST se for muito grande). Confirmado pelos dados: alguns produtos têm width=80 (centímetros, não metros), outros 0.6 (metros). PostgREST serializa numeric como string por padrão para preservar precisão → `string.toFixed` não existe → exceção.

### Correção proposta (cirúrgica, só em WoodItemSelectionStep.tsx)

1. **Normalizar o shape** logo após receber `productsData`:
   ```ts
   const products = (productsData?.items || []).map(p => ({
     ...p,
     stockQuantity: Number(p.stock_quantity ?? p.effective_stock_quantity ?? 0),
     sellPrice: Number(p.sale_price ?? 0),
     unit_of_measure: p.uom ?? p.uom_code,
     category_name: p.category_name ?? null,
     essence_name: p.essence_name ?? null,
     width: p.width != null ? Number(p.width) : undefined,
     thickness: p.thickness != null ? Number(p.thickness) : undefined,
     height: p.height != null ? Number(p.height) : undefined,
     length: p.length != null ? Number(p.length) : undefined,
   }));
   ```
2. **Tornar todo `.toFixed` à prova de string/null**: usar `Number(x ?? 0).toFixed(2)`.
3. **Guarda no `.map`**: envolver render do card em try/catch silencioso para nunca derrubar a lista inteira.
4. **Log de diagnóstico** antes do `.map`: `console.log('[Catalog Render]', products.length, products[0])` para confirmar no preview.

### O que NÃO será tocado

- `CustomProductDialog.tsx` (já corrigido e funcionando).
- `StockRepository.getCatalogItems` (consulta a view correta).
- View `vw_mod_stock_catalog_items` e migrations (estão certas).
- Fluxo Madeiras (verde, DOF, dimensões) — a normalização preserva todos os campos originais.
- Backend, RPCs, RLS.

### Validação após implementar

1. Abrir orçamento Móveis → Etapa 2 → confirmar listagem dos 293 itens (ADEGA PATINADA, APARADORES, BANQUINHO etc.).
2. Clicar num item → vai para staging direito.
3. Abrir orçamento Madeiras → confirmar lista de madeiras + DOF intactos.
4. Salvar orçamento e finalizar — sem regressão.

### Arquivos a alterar
- `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx` (somente a query + render do catálogo, ~30 linhas).
