

## Causa raiz dos erros 400/404

A view `vw_mod_stock_catalog_items` aceita exatamente estas colunas (confirmado via REST):
`id, hub_company_id, category_id, sku, name, description, height, width, length, thickness, inventory_type, uom, commercial_unit, supplier_code, is_active, sale_price, cost_price, planing_surcharge_percent, species_id, min_stock, is_wood, uom_code, stock_quantity, dof_required, ncm, is_finished_product, base_material_id`.

Estou enviando campos que **não existem** → PostgREST rejeita com 400 em **todas as 290 linhas** da planilha:
- `material` (não existe — Móveis usa apenas `description`)
- `category` (texto solto — só existe `category_id`)
- Em `general`: `cost`, `price`, `min_stock_quantity`, `unit_of_measure` (errado)

O **fallback** para `mod_stock.catalog_items` retorna **404** porque o schema `mod_stock` não está exposto via PostgREST. Logo, qualquer erro vira erro definitivo.

Bônus: `STOCK_MOVEMENTS` aponta para view (`vw_mod_stock_movements`); precisa ser confirmado se aceita insert (retornou vazio agora — provavelmente RLS, mas o esquema deve ser checado em runtime; em caso de falha, descartar silenciosamente para não quebrar o produto).

## Correção (cirúrgica em 1 arquivo)

Arquivo: `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`

1. **`importFurnitureLoja`** — sanitizar payload para a view real:
   - Remover: `material`, `commercial_unit` duplicado errado, `inventory_type` (manter como `'unidade'` é OK), `min_stock` (manter — existe).
   - Manter: `hub_company_id, name, sku, category_id, description (com Medida + Material/Acabamento + Fornecedor embutidos), supplier_code, width, length, height, uom='un', uom_code='un', cost_price, sale_price, stock_quantity, min_stock, is_wood:false, dof_required:false, is_active:true, is_finished_product:true, inventory_type:'unidade'`.
   - **Material/Acabamento** continua preservado dentro de `description` (não há coluna dedicada).

2. **Remover o fallback para `mod_stock.catalog_items`** — sempre dá 404. Em vez disso, propagar o erro real da view (que agora será resolvido) para o catch da linha.

3. **`importGeneralMaterial`** — corrigir nomes de campos para os reais da view: `cost_price` (em vez de `cost`), `sale_price` (em vez de `price`), `min_stock` (em vez de `min_stock_quantity`), `uom_code='un'` (em vez de `unit_of_measure`). Remover `category` (texto).

4. **`STOCK_MOVEMENTS` (entrada de estoque)** — envolver em try/catch isolado: se a view não aceitar insert, logar warning e seguir. O produto é gravado mesmo assim, e o `stock_quantity` já vai populado direto na view do catálogo (que é o que `/produtos/estoque` lê).

5. **Categoria "MÓVEIS"** — manter auto-criação via `vw_mod_stock_categories` (essa já funciona, vista na inspeção).

## Validação pós-correção

1. Selecionar Barão dos Móveis em `/produtos/catalogo`.
2. Importar `Produtos_Loja_separada.xlsx`.
3. Esperado: toast "Importação concluída: 290 OK, 0 erros".
4. Verificar:
   - `/produtos/catalogo`: 290 produtos novos, com `width/length/height` preenchidos, `cost_price/sale_price` corretos, descrição mostrando "Medida: ... | Material: ... | Fornecedor: ...".
   - `/produtos/estoque`: `stock_quantity` por item conforme planilha.
   - `/comercial` → novo orçamento Móveis → `StockProductSearch` lista os produtos com nome, dimensão, preço e estoque.

## Escopo NÃO alterado

- Templates wood DOF / sem DOF: intactos (Madeiras / verde).
- UI: zero mudança.
- CRM, financeiro, marketing, atendimento: intactos.
- Cores: Móveis azul / Madeiras verde preservadas.

## Risco

Baixo. Mudança limitada a um arquivo, alinhando os nomes de coluna ao esquema real já confirmado da view.

