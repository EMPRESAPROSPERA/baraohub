import { describe, expect, it } from 'vitest';
import {
  parseWoodQuoteSnapshot,
  rehydrateWoodQuoteItem,
  serializeWoodQuoteItem,
} from './woodQuoteSnapshot';

describe('woodQuoteSnapshot', () => {
  it('serializes and rehydrates a dimensional wood item without losing operational data', () => {
    const snapshot = serializeWoodQuoteItem({
      productId: 'wood-1',
      productName: 'Deck Cumaru',
      code: 'DECK-01',
      quantity: 4,
      unit: 'm2',
      stock_unit: 'm3',
      selectedLength: 2.5,
      width: 10,
      thickness: 2,
      volume_m3: 0.02,
      formula_id: 'm3-to-m2',
      formula_version: 1,
      is_wood: true,
      dof_required: true,
      price: 100,
      total: 400,
      beneficiations: [
        { code: 'sanded', label: 'Lixado', percentage: 5, amount: 5 },
      ],
    });

    expect(snapshot).toMatchObject({
      schema_version: 1,
      product_id: 'wood-1',
      product_code: 'DECK-01',
      is_wood: true,
      dof_required: true,
      commercial_unit: 'm2',
      stock_unit: 'm3',
      pieces: 4,
      volume_m3: 0.02,
      calculation: { status: 'pending_conversion' },
      beneficiations: [{ code: 'sanded', label: 'Lixado' }],
    });

    expect(rehydrateWoodQuoteItem({ product_id: 'wood-1', calc_snapshot: snapshot }))
      .toMatchObject({
        productId: 'wood-1',
        is_wood: true,
        dof_required: true,
        volume_m3: 0.02,
        unit: 'm2',
        length: 2.5,
        base_unit_price: 100,
        formula_id: 'm3-to-m2',
      });

    expect(serializeWoodQuoteItem(rehydrateWoodQuoteItem({
      product_id: 'wood-1',
      calc_snapshot: snapshot,
    }))).toEqual(snapshot);
  });

  it('keeps a common product outside wood and DOF calculations', () => {
    const snapshot = serializeWoodQuoteItem({
      productId: 'common-1',
      productName: 'Prego',
      quantity: 2,
      unit: 'kg',
      is_wood: false,
      dof_required: true,
      volume_m3: 12,
      price: 10,
      total: 20,
    });

    expect(snapshot.is_wood).toBe(false);
    expect(snapshot.dof_required).toBe(false);
    expect(snapshot.volume_m3).toBeNull();
    expect(snapshot.calculation.status).toBe('not_applicable');
  });

  it('does not infer pieces from quantity when wood dimensions are incomplete', () => {
    const snapshot = serializeWoodQuoteItem({
      productName: 'Madeira com largura isolada',
      quantity: 8,
      unit: 'm3',
      is_wood: true,
      width: 10,
      price: 100,
      total: 800,
    });

    expect(snapshot.pieces).toBeNull();
  });

  it('infers pieces from quantity only when wood dimensions are complete', () => {
    const snapshot = serializeWoodQuoteItem({
      productName: 'Peça dimensional completa',
      quantity: 8,
      unit: 'un',
      is_wood: true,
      selectedLength: 2.5,
      width: 10,
      thickness: 2,
      price: 100,
      total: 800,
    });

    expect(snapshot.pieces).toBe(8);
  });

  it('maps legacy planing fields to a generic beneficiation', () => {
    const snapshot = serializeWoodQuoteItem({
      productName: 'Tábua',
      quantity: 1,
      unit: 'un',
      is_wood: true,
      isPlaned: true,
      basePrice: 100,
      planingSurchargePercent: 10,
      price: 110,
      total: 110,
    });

    expect(snapshot.beneficiations).toEqual([
      { code: 'planed', label: 'Aparelhado', percentage: 10, amount: 10 },
    ]);
  });

  it('rejects invalid and unknown snapshot versions explicitly', () => {
    expect(() => parseWoodQuoteSnapshot({})).toThrow('schema_version ausente');
    expect(() => parseWoodQuoteSnapshot({ schema_version: 2 })).toThrow('versão desconhecida');
    expect(() => parseWoodQuoteSnapshot({
      schema_version: 1,
      calculation: { status: 'calculated' },
    })).toThrow('campo obrigatório ausente');
  });

  it('adapts classified legacy items in memory and blocks unsafe legacy items', () => {
    expect(rehydrateWoodQuoteItem({
      product_name: 'Tábua legada',
      quantity: 3,
      unit: 'un',
      length: 2,
      width: 10,
      height: 2,
      is_wood: true,
      dof_required: false,
      unit_price: 20,
      total_price: 60,
      calc_snapshot: { width: 10, height: 2, length: 2 },
    })).toMatchObject({
      is_wood: true,
      pieces: 3,
      calc_snapshot: { schema_version: 1 },
    });

    expect(() => rehydrateWoodQuoteItem({
      product_name: 'Item legado sem classificação',
      quantity: 1,
      unit: 'un',
      calc_snapshot: { width: 10 },
    })).toThrow('Reabertura bloqueada');
  });
});
