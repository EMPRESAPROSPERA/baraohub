import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('WoodQuotationModule safety boundary', () => {
  it('does not mount destructive quotation mutations or dialogs', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../WoodQuotationModule.tsx'),
      'utf8',
    );

    expect(source).not.toContain('useQuotationMutations');
    expect(source).not.toContain('QuotationApprovalDialog');
    expect(source).not.toContain('QuotationDeleteConfirm');
    expect(source).not.toContain('convertToOrderMutation');
    expect(source).not.toContain('hardDeleteMutation');
    expect(source).toContain('<SalesQuotationDialog');
    expect(source).toContain('modalStates.setQuotationToEdit(quote)');
  });
});
