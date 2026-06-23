import { describe, expect, it } from 'vitest';

import {
  COMPANY_IDS,
  isMadeirasCompany,
  isMadeirasCompanyCode,
  isMoveisCompanyCode,
  normalizeCompanyCode,
} from './companies';

describe('company constants', () => {
  it('normalizes company codes before niche checks', () => {
    expect(normalizeCompanyCode(' madeiras ')).toBe('MADEIRAS');
  });

  it('accepts canonical and legacy Madeiras codes', () => {
    expect(isMadeirasCompanyCode('MADEIRAS')).toBe(true);
    expect(isMadeirasCompanyCode('MADEREIRA')).toBe(true);
    expect(isMadeirasCompanyCode('MAD')).toBe(true);
    expect(isMadeirasCompanyCode('LUMBER')).toBe(true);
  });

  it('accepts canonical Madeiras company id even when code is stale', () => {
    expect(isMadeirasCompany('LEGACY', COMPANY_IDS.MADEIRAS)).toBe(true);
  });

  it('keeps Moveis isolated from Madeiras aliases', () => {
    expect(isMoveisCompanyCode('MOVEIS')).toBe(true);
    expect(isMoveisCompanyCode('MADEREIRA')).toBe(false);
    expect(isMadeirasCompanyCode('MOVEIS')).toBe(false);
  });
});
