import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('SalesQuotationDialog wood snapshot boundary', () => {
  it('applies snapshot serialization and rehydration only outside the furniture flow', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../SalesQuotationDialog.tsx'),
      'utf8',
    );

    expect(source).toMatch(/return isMoveis\s*\?\s*mappedItem/);
    expect(source).toContain('serializeWoodQuoteItem');
    expect(source).toContain('isMoveis ? legacyItem : rehydrateWoodQuoteItem(legacyItem)');
    expect(source).toContain('WOOD_ALLOWED_STATUSES');
    expect(source).toContain('UNSAFE_LEGACY_QUOTE_MESSAGE');
    expect(source).toContain("title: 'Edição bloqueada'");
    expect(source).toContain('if (initialDataResult.error || !initialDataResult.data)');
    expect(source).toContain('if (isMoveis) throw error');
  });
});
