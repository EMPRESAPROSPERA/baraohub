import { describe, expect, it } from 'vitest';

import {
  filterAndPaginateCatalogProducts,
  isOperationalCatalogProduct,
  isSellableCatalogProduct,
} from './productOperationalGuards';

describe('catalog product visibility guards', () => {
  const furnitureStockProduct = {
    id: 'product-1',
    name: 'Mesa de jantar',
    sku: 'MOV-001',
    unit_of_measure: 'UN',
    is_active: true,
    status: 'active',
    sale_price: 0,
    category_id: null,
  };

  it('keeps an active furniture stock product operational without price or category', () => {
    expect(isOperationalCatalogProduct(furnitureStockProduct)).toBe(true);
  });

  it('does not treat the same incomplete commercial record as sellable for wood', () => {
    expect(isSellableCatalogProduct(furnitureStockProduct)).toBe(false);
  });

  it.each(['archived', 'deleted', 'incomplete'])('blocks %s products from both flows', (status) => {
    expect(isOperationalCatalogProduct({ ...furnitureStockProduct, status })).toBe(false);
  });

  it('filters before paginating so a valid product after the first source page remains visible', () => {
    const blockedProducts = Array.from({ length: 60 }, (_, index) => ({
      ...furnitureStockProduct,
      id: `blocked-${index}`,
      sku: `BLOCKED-${index}`,
      status: 'archived',
    }));
    const validProduct = { ...furnitureStockProduct, id: 'valid-after-first-page' };

    const result = filterAndPaginateCatalogProducts(
      [...blockedProducts, validProduct],
      { onlyOperational: true },
      1,
      50,
    );

    expect(result.count).toBe(1);
    expect(result.items).toEqual([validProduct]);
  });
});
