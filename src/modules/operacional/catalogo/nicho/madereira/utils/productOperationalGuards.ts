type CatalogLike = Record<string, unknown>;

const BLOCKED_PRODUCT_STATUSES = new Set([
  'draft',
  'rascunho',
  'incomplete',
  'incompleto',
  'archived',
  'arquivado',
  'deleted',
  'excluido',
  'excluído',
]);

export function getCatalogUnit(product: CatalogLike): string {
  return String(
    product.unit_of_measure ??
    product.commercial_unit ??
    product.uom_code ??
    product.uom ??
    product.unit ??
    ''
  ).trim();
}

export function getCatalogSalePrice(product: CatalogLike): number {
  const value = product.sale_price ?? product.sellPrice ?? product.sell_price ?? product.price;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getCatalogStockQuantity(product: CatalogLike): number {
  const value = product.stock_quantity ?? product.effective_stock_quantity ?? product.current_quantity ?? product.current_stock;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function isOperationalCatalogProduct(product: CatalogLike): boolean {
  if (product.is_active === false) return false;

  const status = String(product.status ?? '').trim().toLowerCase();
  if (BLOCKED_PRODUCT_STATUSES.has(status)) return false;

  const name = String(product.name ?? '').trim();
  const sku = String(product.sku ?? product.sku_readable ?? '').trim();
  const unit = getCatalogUnit(product);

  return Boolean(name && sku && unit);
}

export function isSellableCatalogProduct(product: CatalogLike): boolean {
  if (!isOperationalCatalogProduct(product)) return false;
  if (getCatalogSalePrice(product) <= 0) return false;

  const hasCategory = Boolean(
    product.category_id ||
    product.category_name ||
    product.categoryName
  );

  return hasCategory;
}

interface CatalogVisibilityOptions {
  onlyOperational?: boolean;
  onlySellable?: boolean;
}

export function filterAndPaginateCatalogProducts<T extends CatalogLike>(
  products: T[],
  filters: CatalogVisibilityOptions,
  page: number,
  pageSize: number,
): { items: T[]; count: number } {
  const visibleProducts = filters.onlySellable
    ? products.filter(isSellableCatalogProduct)
    : filters.onlyOperational
      ? products.filter(isOperationalCatalogProduct)
      : products;
  const from = Math.max(0, (page - 1) * pageSize);

  return {
    items: visibleProducts.slice(from, from + pageSize),
    count: visibleProducts.length,
  };
}
