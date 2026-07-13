import { describe, expect, it } from 'vitest';

import {
  getCatalogItemValidationError,
  getCatalogVisibilityFilters,
} from './catalogVisibility';

describe('getCatalogVisibilityFilters', () => {
  it('shows active operational stock products in the furniture flow', () => {
    expect(getCatalogVisibilityFilters('moveis')).toEqual({ onlyOperational: true });
  });

  it('keeps the stricter sellable-product policy in the wood flow', () => {
    expect(getCatalogVisibilityFilters('madereira')).toEqual({ onlySellable: true });
  });

  it('defaults unknown niches to the safer sellable-product policy', () => {
    expect(getCatalogVisibilityFilters()).toEqual({ onlySellable: true });
  });
});

describe('catalog item staging validation', () => {
  const stockProduct = {
    productName: 'Mesa de jantar',
    quantity: 1,
    price: 0,
  };

  it('asks for a price when an operational stock product has no registered sale price', () => {
    expect(getCatalogItemValidationError(stockProduct)).toContain('preço unitário');
  });

  it('allows the same product after the seller informs a positive price', () => {
    expect(getCatalogItemValidationError({ ...stockProduct, price: 1250 })).toBeNull();
  });
});
