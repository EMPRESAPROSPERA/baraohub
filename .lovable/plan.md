

## Fix cirúrgico — Preço R$ 0,00 no catálogo lateral do orçamento

### Causa raiz confirmada

Arquivo: `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`

A view `vw_mod_stock_catalog_items` expõe a coluna **`sale_price`** (snake_case). O card lateral lê `product.sellPrice` (camelCase) na linha 361:

```tsx
R$ {(product.sellPrice || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
```

Como `sellPrice` não existe no objeto retornado, cai sempre em `0` → exibe **R$ 0,00**.

Já o `handleProductClick` (linha 127) tem fallback `product.sellPrice || product.sale_price || 0`, por isso, ao clicar no produto, o preço correto aparece no painel de staging/dimensional.

### Escopo do fix (1 arquivo, 1 linha efetiva)

**Arquivo:** `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`

**Linha 361 — alterar leitura do preço no card do catálogo:**

```tsx
// Antes
R$ {(product.sellPrice || 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}

// Depois
R$ {(product.sellPrice ?? product.sale_price ?? 0).toLocaleString('pt-BR', {minimumFractionDigits: 2})}
```

Mantém compatibilidade com qualquer caminho que ainda traga `sellPrice` (módulos comerciais que já normalizam, como `useQuotationQueries`), mas usa `sale_price` quando o dado vem cru da view (caso atual via `stockRepository.getCatalogItems`).

### Fora de escopo (não tocar agora)

- Trigger / persistência de itens
- `QuotationModule.tsx` / `QuotationViewDialog.tsx` (já corrigidos no P0 anterior)
- PDF / `useQuotationPDF`
- `StockRepository.getDashboardStats` (também tem bug lendo `sell_price`, mas é outra tela — fora do pedido atual)
- Catálogo de Estoque (`Catalogo.tsx`, `CatalogList.tsx`) — outro contexto
- Dashboard, logística, layout

### Validação

1. Abrir orçamento (novo ou edição) na rota `/comercial/orcamentos/lista`.
2. No painel "Catálogo" lateral, confirmar que cada produto exibe o preço real (ex.: `R$ 120,00`) em vez de `R$ 0,00`.
3. Clicar em 1 produto e confirmar que o preço continua chegando correto no staging (não houve regressão).
4. Buscar por nome → cards continuam mostrando preço correto.

