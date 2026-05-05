# Correção cirúrgica — WoodItemSelectionStep.tsx (Móveis catálogo)

**Arquivo único:** `src/modules/comercial/vendas/nicho/madereira/components/steps/WoodItemSelectionStep.tsx`

## Mudanças

### 1. Reverter normalização (linhas 111-129)
Remover o `.map` de normalização camelCase. Voltar a usar `productsData?.items` diretamente em snake_case (formato real da view `vw_mod_stock_catalog_items`). Remover `enabled` duplicado.

```ts
enabled: !!userCompany,
});
const products = (productsData?.items || []) as any[];
```

### 2. `handleProductClick` (linhas 144-174)
Trocar leituras camelCase → snake_case:
- `product.sellPrice` → `product.sale_price`
- `product.uom || product.unit_of_measure` → `product.uom`
- `product.stockQuantity` (não usado aqui, mas conferir)
- Manter `is_wood`, `dof_required`, `planing_surcharge_percent`, `width`, `thickness`, `height`, `essence_name`, `category_name`, `sku` (já snake_case na view).

### 3. Render do catálogo (linhas 358-440)
- Remover `try/catch` por item (mas manter guardas `?? 0` em `.toFixed`).
- Trocar `product.sellPrice` → `product.sale_price`, `product.stockQuantity` → `product.stock_quantity`, `product.uom` (já snake).
- Manter `available_dimensions` opcional com `Array.isArray` guard.

### 4. Cache busting
Manter `console.log` apenas para diagnóstico inicial; usuário pode forçar `Ctrl+Shift+R` se chunk antigo persistir (memory `chunk-load-recovery`).

## Preservação Madeiras
- `is_wood`, `dof_required`, `available_dimensions`, `planing_surcharge_percent`, cálculo de m³ via `calculateItemM3` — todos mantidos intactos.
- Fluxo de `useWoodStockByLength`, `useDofBalance`, `dimensionBalances` não alterado.

## Não tocar
Banco, migrations, view, `StockRepository`, `CustomProductDialog`, `useSalesQuotationForm`.

## Validação manual pós-deploy (usuário)
1. Móveis: novo orçamento → catálogo aparece com cards.
2. Adicionar produto do catálogo → vai para staging.
3. Adicionar item personalizado → coexiste no orçamento.
4. Salvar misto → persiste no banco.
5. Aprovar → pedido → OS.
6. Madeiras: orçamento DOF + comprimento + m³ continua OK.
7. Console limpo (sem TypeError/toFixed).
