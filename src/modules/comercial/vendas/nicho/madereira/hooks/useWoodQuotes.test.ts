import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('useWoodQuotes contract', () => {
  it('uses only the official wood quote type', () => {
    const source = fs.readFileSync(path.resolve(__dirname, './useWoodQuotes.ts'), 'utf8');

    expect(source).toContain("type: 'wood'");
    expect(source).toContain('"wood"');
    expect(source).not.toContain('sale_wood');
    expect(source).not.toContain('furniture');
  });

  it('does not change the furniture quote type contract', () => {
    const source = fs.readFileSync(path.resolve(__dirname, './useFurnitureQuotes.ts'), 'utf8');

    expect(source).toContain("type: 'furniture'");
    expect(source).not.toContain("type: 'wood'");
  });
});
