

## Correção cirúrgica do erro `'materials' column not found` no save de produto

### Causa raiz confirmada

`materials` é um array usado pelo wizard (e consumido por `useProductSKU.ts` para gerar o SKU legível), mas **não existe como coluna física** em `mod_stock.catalog_items`. Material é uma entidade própria, gerida por `MaterialsManager.tsx` na tabela `mod_stock.materials`, com mapeamento N:N via `category_allowed_materials`.

Hoje em `useProductMutation.ts` o campo `materials`:
- não está em `VIRTUAL_FIELDS` (vaza para o `update`/`insert`)
- e ainda é **injetado explicitamente** no payload quando é criação:
  ```ts
  if (!editingProductId && !payload.materials) payload.materials = [];
  ```
- Resultado: PostgREST rejeita com `Could not find the 'materials' column`.

Mesmo padrão já corrigido para `furniture_type`, `finish`, `dimensions`, `doors`, `accessories`.

### Escopo (mínimo)

#### `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`

1. Adicionar `'materials'` à lista `VIRTUAL_FIELDS` (mesma seção dos outros campos sem coluna física).
2. Remover o bloco que injeta `materials = []` no payload de criação:
   ```ts
   if (!editingProductId && !payload.materials) payload.materials = [];
   ```
   Esse bloco era a única razão para `materials` ser repassado em insert; com `materials` virtual, ele só atrapalha.

Comentário inline: "materials é entidade N:N gerida em mod_stock.materials; não persistir como coluna de catalog_items".

### Fora de escopo

- não tocar em `useProductSKU.ts` (continua usando `formData.materials` para gerar SKU legível — apenas leitura local)
- não tocar em `MaterialsManager.tsx`
- não tocar em `StockRepository.ts`
- não criar coluna nova
- não tocar em MADEIRAS/MOVEIS além desse hook compartilhado (a correção é neutra para os dois nichos, igual à anterior)
- não abrir P1/P2 da auditoria

### Limitação aceita

Como hoje, a associação produto ↔ materiais não é persistida pelo wizard nesse caminho. Se houver necessidade futura de gravar essa relação, será via tabela de junção dedicada (ex.: `mod_stock.product_materials`), em rodada própria.

### Arquivos alterados

1. `src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts`

### Validação

1. `/produtos/catalogo` → editar produto MOVEIS → salvar → toast de sucesso, sem erro de coluna.
2. Criar novo produto MOVEIS sem mexer em materiais → salvar → ok.
3. Criar/editar produto MADEIRAS com material selecionado → salvar → ok (material não é mais empurrado para `catalog_items`).
4. Reabrir os produtos → `name`, `cost_price`, `sale_price`, `uom_code`, `min_stock` persistidos.

### Risco

Mínimo. Apenas amplia `VIRTUAL_FIELDS` e remove uma injeção que já não tinha destino físico.

