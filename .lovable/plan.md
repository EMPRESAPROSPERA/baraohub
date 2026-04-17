
O usuário está reforçando: o nicho é **Móveis** (azul), não Madeiras. O arquivo `useProductBulkImport.ts` está fisicamente em `nicho/madereira/` mas é compartilhado — é exatamente lá que mora o template `furniture_loja` que importa para Barão dos Móveis. Confirmação anotada. Sigo com a correção cirúrgica já aprovada anteriormente, com foco 100% em Móveis.

## Escopo confirmado: Barão dos Móveis (azul)

- Empresa alvo: `COMPANY_CODES.MOVEIS` (`effectiveCompanyId`).
- Planilha: `Produtos_Loja_separada.xlsx` (290 linhas).
- View alvo: `vw_mod_stock_catalog_items`.
- Categoria: `MÓVEIS` (auto-criada se não existir).
- Madeiras (verde): **zero impacto** — parsers `wood_dof` / `wood_no_dof` não serão tocados.

## Causa raiz do erro 400 atual

A view `vw_mod_stock_catalog_items` aceita apenas estas colunas:
`id, hub_company_id, category_id, sku, name, description, height, width, length, thickness, inventory_type, uom, commercial_unit, supplier_code, is_active, sale_price, cost_price, planing_surcharge_percent, species_id, min_stock, is_wood, uom_code, stock_quantity, dof_required, ncm, is_finished_product, base_material_id`.

O parser `furniture_loja` envia campos inexistentes (`material`, `category`, etc.) → 400 em todas as linhas. O fallback para `mod_stock.catalog_items` dá 404 porque o schema não está exposto via PostgREST.

## Correção cirúrgica (1 arquivo)

**Arquivo**: `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`  
*(localização física legada; lógica é do nicho Móveis — registrar em comentário no topo da função `importFurnitureLoja`)*

1. **`importFurnitureLoja`** — sanitizar payload para a view real:
   - Remover: `material`, `category` (texto), qualquer campo fora da lista oficial.
   - Manter: `hub_company_id`, `name`, `sku`, `category_id`, `description` (com Medida + Material/Acabamento + Fornecedor concatenados), `supplier_code`, `width`, `length`, `height`, `uom='un'`, `uom_code='un'`, `cost_price`, `sale_price`, `stock_quantity`, `min_stock`, `is_wood:false`, `dof_required:false`, `is_active:true`, `is_finished_product:true`, `inventory_type:'unidade'`.
   - Material/Acabamento preservado dentro de `description` (não há coluna dedicada na view).

2. **Remover fallback para `mod_stock.catalog_items`** — sempre dá 404. Propagar erro real da view para o catch da linha.

3. **`STOCK_MOVEMENTS` (entrada inicial)** — envolver em try/catch isolado: se a view não aceitar insert, logar warning e seguir. Produto é gravado com `stock_quantity` direto, que é o que `/produtos/estoque` lê.

4. **Categoria `MÓVEIS`** — manter auto-criação via `vw_mod_stock_categories`.

5. **Comentário no topo do arquivo**: deixar explícito que `importFurnitureLoja` pertence ao nicho Móveis (azul), apesar do path legado `nicho/madereira/`.

## NÃO alterado
- `importGeneralMaterial` (genérico): não vou tocar nesta passada — o foco é Móveis com template `furniture_loja`.
- Parsers wood DOF / sem DOF: intactos.
- UI, cores, CRM, financeiro, atendimento, marketing: intactos.

## Validação
1. `/produtos/catalogo` (Móveis selecionada) → importar `Produtos_Loja_separada.xlsx`.
2. Toast esperado: "290 OK, 0 erros".
3. Conferir `width/length/height`, `cost_price`, `sale_price`, `supplier_code`, descrição com "Medida: … | Material: … | Fornecedor: …".
4. `/produtos/estoque`: `stock_quantity` por item.
5. `/comercial` → orçamento Móveis → `StockProductSearch` lista os 290 produtos com nome, dimensão, preço e estoque.

## Risco
Baixo. Mudança limitada à função `importFurnitureLoja`. Alinhamento direto com o esquema real já confirmado da view.
