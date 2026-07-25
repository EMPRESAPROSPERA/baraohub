import { describe, expect, it } from 'vitest';
import {
  getProfileSellerName,
  resolveFurnitureSellerName,
} from './FurniturePDFService';

describe('FurniturePDFService seller resolution', () => {
  it('keeps the OS seller ahead of the legacy quote seller and current user', () => {
    expect(resolveFurnitureSellerName('Vendedor da OS', 'Vendedor do orçamento', 'Usuário atual'))
      .toBe('Vendedor da OS');
  });

  it('uses the legacy quote seller when the OS has no seller snapshot', () => {
    expect(resolveFurnitureSellerName(null, 'Vendedor do orçamento', 'Usuário atual'))
      .toBe('Vendedor do orçamento');
  });

  it('uses the current user only when persisted seller data is unavailable', () => {
    expect(resolveFurnitureSellerName('  ', null, 'Usuário atual'))
      .toBe('Usuário atual');
  });

  it('formats persisted profile names without producing blank sellers', () => {
    expect(getProfileSellerName({ first_name: 'Ana', last_name: 'Silva' })).toBe('Ana Silva');
    expect(getProfileSellerName({ email: 'vendas@barao.test' })).toBe('vendas@barao.test');
    expect(getProfileSellerName({ first_name: '  ', last_name: '' })).toBeNull();
  });
});
