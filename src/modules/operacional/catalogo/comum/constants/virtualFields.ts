/**
 * Lista única e canônica de campos "virtuais" do catálogo de produtos.
 *
 * Estes campos NUNCA devem ser enviados como colunas físicas para
 * `mod_stock.catalog_items` em DML (insert/update). Eles são:
 *  - derivados de views (sku_readable, effective_stock_quantity, ...)
 *  - relacionais N:N gerenciados em outras tabelas (categories, materials, item_tags, item_categories)
 *  - estruturas UI multi-papel sem coluna física dedicada (measurements, dimensions, furniture_specs)
 *  - aliases camelCase que possuem snake_case correspondente (resolvidos no hook)
 *
 * Centralizar aqui evita o ciclo recorrente de "campo X não existe na tabela"
 * a cada novo campo do wizard. Importado por:
 *  - src/modules/operacional/catalogo/comum/hooks/useProductMutation.ts
 *  - src/modules/operacional/estoque/nicho/madereira/repositories/StockRepository.ts
 */
export const CATALOG_VIRTUAL_FIELDS = [
  // Relações N:N / agregações
  'category_id',
  'categoryIds',
  'item_categories',
  'item_tags',
  'materials',
  'species_catalog',
  'stock_balances',
  'units',
  'catalog_fiscal_data',

  // Estoque derivado
  'current_quantity',
  'effective_stock_quantity',
  'dimension_stock_sum',
  'has_stock_ordering',
  'stock_quantity',

  // Identificadores derivados
  'sku_readable',
  'sku_hash',
  'commercial_unit',

  // Lookups derivados injetados pelo adapter em useCatalogItems
  // (display-only — NÃO são colunas físicas em mod_stock.catalog_items)
  'category_name',
  'unit_of_measure',
  'essence_name',

  // Timestamps gerenciados pelo banco
  'created_at',
  'updated_at',

  // Flags / classificações UI
  'is_finished_product',
  'inventory_type',

  // Aliases camelCase (snake_case já normalizado upstream)
  'costPrice',
  'sellPrice',
  'minStock',
  'currentStock',

  // Atributos UI sem coluna física (futuro: furniture_specs JSONB)
  'uom',
  'thickness',
  'material',
  'weight_kg',
  'volume_l',
  'sales_unit_id',
  'stock_unit_id',
  'furniture_type',
  'finish',
  'dimensions',
  'doors',
  'accessories',

  // Estrutura UI multi-papel (PRICING/STOCK/LOGISTICS) — futuro: product_measurements JSONB
  'measurements',
] as const;

export type CatalogVirtualField = (typeof CATALOG_VIRTUAL_FIELDS)[number];
