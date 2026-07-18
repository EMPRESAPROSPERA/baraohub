import { describe, expect, it } from 'vitest';

import {
  resolveSalesQuotationCompanyId,
  shouldOpenSalesQuotationDialog,
} from './salesQuotationScope';

describe('resolveSalesQuotationCompanyId', () => {
  const companies = [
    { id: 'madeiras-id', code: 'BARAO_MADEIRAS' },
    { id: 'moveis-id', code: 'BARAO_MOVEIS' },
  ];

  it('prioritizes the company that matches the active code', () => {
    expect(resolveSalesQuotationCompanyId('BARAO_MOVEIS', companies, 'madeiras-id')).toBe('moveis-id');
  });

  it('falls back to the scoped company when the list is not ready', () => {
    expect(resolveSalesQuotationCompanyId('BARAO_MOVEIS', undefined, 'moveis-id')).toBe('moveis-id');
  });

  it('returns undefined when no company can be resolved', () => {
    expect(resolveSalesQuotationCompanyId('BARAO_MOVEIS', [], undefined)).toBeUndefined();
  });

  it('does not reuse a stale scoped company after the company list is loaded', () => {
    expect(resolveSalesQuotationCompanyId('BARAO_MOVEIS', companies, 'stale-id')).toBe('moveis-id');
    expect(resolveSalesQuotationCompanyId('UNKNOWN_COMPANY', companies, 'stale-id')).toBeUndefined();
  });
});

describe('shouldOpenSalesQuotationDialog', () => {
  it('lets Móveis open with the company resolved from the active code', () => {
    expect(shouldOpenSalesQuotationDialog({
      isOpen: true,
      isFurniture: true,
      resolvedCompanyId: 'moveis-id',
      scopedCompanyId: 'madeiras-id',
    })).toBe(true);
  });

  it('preserves the previous Madeiras scope-mismatch block', () => {
    expect(shouldOpenSalesQuotationDialog({
      isOpen: true,
      isFurniture: false,
      resolvedCompanyId: 'madeiras-id',
      scopedCompanyId: 'moveis-id',
    })).toBe(false);
  });

  it('preserves the previous Madeiras opening behavior without a mismatch', () => {
    expect(shouldOpenSalesQuotationDialog({
      isOpen: true,
      isFurniture: false,
      resolvedCompanyId: 'madeiras-id',
      scopedCompanyId: 'madeiras-id',
    })).toBe(true);
  });
});
