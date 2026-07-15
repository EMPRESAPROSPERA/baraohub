import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('QuotationModule order conversion safety', () => {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../QuotationModule.tsx'),
    'utf8',
  );

  it('uses an in-app controlled confirmation instead of window.confirm', () => {
    expect(source).not.toContain("window.confirm('Converter este orçamento");
    expect(source).toContain('open={!!quotationPendingConversion}');
    expect(source).toContain('<AlertDialogTitle>Converter orçamento em pedido?</AlertDialogTitle>');
    expect(source).toContain('setQuotationPendingConversion(quotation)');
  });

  it('prevents duplicate conversion while the mutation is pending', () => {
    expect(source).toContain('disabled: blockedNoItems || convertToOrderMutation.isPending');
    expect(source).toContain('if (!quotationPendingConversion || convertToOrderMutation.isPending) return;');
    expect(source).toContain('convertToOrderMutation.mutate(quotationPendingConversion.id)');
  });

  it('closes the controlled confirmation only after a successful conversion', () => {
    const successHandler = source.slice(
      source.indexOf('onSuccess: ({ orderNumber, orderId, osCount })'),
      source.indexOf('onError: (error: unknown)', source.indexOf('onSuccess: ({ orderNumber, orderId, osCount })')),
    );

    expect(successHandler).toContain('setQuotationPendingConversion(null)');
    expect(source).toContain('event.preventDefault()');
  });
});
