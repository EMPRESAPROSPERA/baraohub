## Problema

Ao excluir um lote DOF, a UI mostra:

> Erro ao buscar cargas do DOF: Could not find a relationship between 'vw_mod_stock_dof_items' and 'vw_mod_stock_catalog_items' in the schema cache

## Causa raiz

Mesmo padrão de bug do `useDofLotes.ts` que já corrigimos: o hook `useDeleteDofLote.ts` faz um embed PostgREST entre **duas views** (`vw_mod_stock_dof_items` ↔ `vw_mod_stock_catalog_items`). PostgREST só infere relacionamentos a partir de FKs em **tabelas base** — não entre views — então retorna `PGRST200` e a exclusão é abortada antes mesmo de tocar no banco.

Nenhuma mudança no banco, nenhuma migration, nenhuma alteração em Móveis. Correção é puramente no frontend.

## Mudança

Arquivo: `src/modules/operacional/estoque/nicho/madereira/hooks/useDeleteDofLote.ts`

1. Trocar o `select` com embed `product:vw_mod_stock_catalog_items!product_id(...)` por um `select` simples das cargas.
2. Coletar os `product_id` distintos retornados.
3. Fazer uma segunda query em `vw_mod_stock_catalog_items` filtrando por `id IN (...)` e `hub_company_id` para hidratar `id`, `stock_quantity` e `name`.
4. Anexar o produto hidratado em cada `carga.product` antes do loop de reversão de estoque.

Toda a lógica subsequente (reversão de `stock_quantity`, ajuste em `STANDARD_LENGTHS`, exclusão de movimentações e DELETE final do lote) permanece idêntica.

## Validação

- Abrir tela DOF / Lotes
- Excluir um dos 4 lotes existentes (ex.: DOF-Teste, 99876, 2911 ou 564738)
- Confirmar: sem erro PGRST200, toast "DOF excluído com sucesso", lote some da lista
- Demais hooks DOF (listagem, FIFO, saída) já funcionando — não são tocados
