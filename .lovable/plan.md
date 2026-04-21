

## Correção: `'measurements' column not found` no save de produto

### Causa raiz

Mesmo padrão das rodadas anteriores. O payload enviado contém `measurements` (array com PRICING/STOCK/LOGISTICS gerado pelo wizard), mas `mod_stock.catalog_items` não tem essa coluna. PostgREST rejeita com `PGRST204`.

Confirmado no log do console:
```
"measurements": [{ "role": "PRICING", ... }, { "role": "STOCK", ... }, { "role": "LOGISTICS", ... }]
→ Could not find the 'measurements' column of 'catalog_items'
```

`measurements` não está em `VIRTUAL_FIELDS` em `useProductMutation.ts`, então vaza para o insert/update.

### Escopo (mínimo)

#### `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`

Adicionar `'measurements'` à constante `VIRTUAL_FIELDS`, ao lado dos demais campos virtuais já blindados (`furniture_type`, `finish`, `dimensions`, `materials`, etc.).

Comentário inline: "measurements é estrutura UI multi-papel (PRICING/STOCK/LOGISTICS); persistência real depende de coluna JSONB dedicada (P1)".

### Fora de escopo

- não tocar em banco / não criar coluna `measurements` ou JSONB
- não tocar no wizard que gera `measurements`
- não tocar em MADEIRAS nem em MOVEIS além desse hook compartilhado (correção neutra)
- não tocar em `StockRepository.ts`
- não abrir P1/P2

### Limitação aceita

`measurements` continua **não persistido** no banco após esta correção, igual aos outros campos UI já neutralizados. A persistência real será tratada quando P1 (coluna JSONB dedicada em `catalog_items`) for aprovado.

### Arquivos alterados

1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts` (uma linha em `VIRTUAL_FIELDS`)

### Validação

1. `/produtos/catalogo` → editar "ADEGA EM X PATINA" → Salvar.
2. Confirmar: toast de sucesso, sem `PGRST204`, sem menção a `measurements`.
3. Reabrir o produto → `name`, `cost_price`, `sale_price`, `uom_code`, `min_stock` persistidos.
4. Smoke MADEIRAS: editar produto de madeira, salvar — sem regressão.

### Risco

Mínimo. Apenas amplia a lista de exclusão já existente.

