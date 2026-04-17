
Diagnóstico confirmado: o erro não está mais no payload do Móveis. O console mostra `55000 cannot insert into view "vw_mod_stock_catalog_items"`, ou seja, a view está read-only no banco.

Causa raiz real:
- Existe uma migration que criou triggers `INSTEAD OF INSERT/UPDATE/DELETE` para `vw_mod_stock_catalog_items` (`20260208000007_make_view_writable.sql`).
- Depois disso, outras migrations voltaram a dar `DROP VIEW / CREATE OR REPLACE VIEW` em `vw_mod_stock_catalog_items`.
- Quando a view é recriada, os triggers são perdidos. Resultado: o frontend envia payload válido, mas o PostgREST responde 500 porque a view atual não é automaticamente atualizável.

Plano de correção cirúrgica:

1. Corrigir a superfície de escrita no banco
- Criar uma nova migration para reabilitar escrita em `vw_mod_stock_catalog_items`.
- Opção mais segura: recriar os triggers `INSTEAD OF INSERT/UPDATE/DELETE` na view atual, compatíveis com as colunas reais usadas por Móveis.
- Garantir que isso aconteça depois da definição final da view, para não ser perdido novamente.

2. Blindar a arquitetura para não quebrar de novo
- Ajustar `src/core/utils/supabase-tables.ts` para separar claramente:
  - leitura: `TABLES.CATALOG_ITEMS = 'vw_mod_stock_catalog_items'`
  - escrita: `TABLES.CATALOG_ITEMS_WRITABLE = 'vw_mod_stock_catalog_items_writable'` ou manter a própria `vw_mod_stock_catalog_items` apenas se a migration final garantir triggers permanentes.
- Preferência técnica: usar uma view simples de escrita (`SELECT * FROM mod_stock.catalog_items`) para DML e deixar a view rica para leitura.

3. Ajustar o importador de Móveis
- Em `src/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport.ts`:
  - `importFurnitureLoja` deve gravar na superfície de escrita estável, não na view rica read-only.
  - Manter o payload já sanitizado para Móveis:
    `hub_company_id, category_id, sku, name, description, width, length, height, supplier_code, uom, uom_code, commercial_unit, cost_price, sale_price, stock_quantity, min_stock, is_wood, dof_required, is_active, is_finished_product, inventory_type`.
  - Manter `description` com Medida + Material/Acabamento + Fornecedor.
  - Manter `STOCK_MOVEMENTS` como não bloqueante.

4. Validar o fluxo completo do Barão dos Móveis
- `/produtos/catalogo`: importar a planilha sem 500.
- `/produtos/estoque`: confirmar `stock_quantity`, custo e venda.
- `/comercial`: confirmar que os itens entram no seletor de produtos e podem virar orçamento corretamente.

5. Ajustes secundários que encontrei na auditoria
- O exportador ainda lê campos legados (`cost`, `price`, `min_stock_quantity`, `unit_of_measure`) enquanto a view atual expõe `cost_price`, `sale_price`, `min_stock`, `uom`. Vou alinhar isso na mesma passada para evitar exportação inconsistente.
- Há hooks do catálogo/comercial que ainda dependem de nomes legados/fluxos mistos; não vou refatorar geral, apenas garantir que os produtos importados do nicho Móveis apareçam corretamente no estoque e no orçamento.

Escopo mantido:
- Foco 100% em Móveis (azul).
- Sem mexer nos parsers wood DOF / sem DOF.
- Sem mudanças visuais.
- Sem tocar Atendimento, Marketing, Financeiro ou CRM fora do necessário para o produto aparecer no orçamento.

Entrega esperada após implementação:
- Importação da `Produtos_Loja_separada.xlsx` sem erro 500.
- 290 itens inseridos no catálogo/estoque.
- Produtos pesquisáveis no Comercial com nome, dimensões, preço e estoque.
