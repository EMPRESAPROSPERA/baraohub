import { describe, expect, it } from 'vitest';
import {
  getDofColorLabelForPdf,
  getTotalDofVolumeM3ForPdf,
  hasDofTracking,
  normalizeWoodQuoteItemForPdf,
  shouldShowDofVolumeColumns,
} from '../WoodQuotationPDFGenerator';

describe('normalizeWoodQuoteItemForPdf', () => {
  it('mantem quantidade em pecas e calcula metragem cubica para item DOF', () => {
    const item = normalizeWoodQuoteItemForPdf({
      product_name: 'Prancha Cumaru',
      code: 'BM-CUMARU-001',
      material: 'Cumaru',
      length: 3,
      width: 10,
      height: 5,
      dof_number: 'DOF-123',
      dof_color_tag: 'azul',
      quantity: 10,
      unit_price: 120,
      total_price: 1200,
      unit: 'm3',
    });

    expect(item.quantity).toBe(10);
    expect(item.unit).toBe('pc');
    expect(item.volume_m3).toBe(0.15);
    expect(item.dof_number).toBe('DOF-123');
    expect(item.dof_color_tag).toBe('azul');
    expect(getDofColorLabelForPdf(item)).toBe('azul');
  });

  it('preserva volume m3 persistido quando ja veio do estoque/DOF', () => {
    const item = normalizeWoodQuoteItemForPdf({
      product_name: 'Viga Garapeira',
      quantity: 4,
      unit_price: 100,
      total_price: 400,
      unit: 'pc',
      volume_m3: 0.321,
      dof_number: 'DOF-999',
    });

    expect(item.quantity).toBe(4);
    expect(item.unit).toBe('pc');
    expect(item.volume_m3).toBe(0.321);
  });

  it('preserva Deck em m2 e calcula m3 para baixa de estoque', () => {
    const item = normalizeWoodQuoteItemForPdf({
      product_name: 'Deck Cumaru',
      material: 'Cumaru',
      quantity: 12,
      unit_price: 185,
      total_price: 2220,
      unit: 'm2',
      height: 2.5,
    });

    expect(item.quantity).toBe(12);
    expect(item.unit).toBe('m2');
    expect(item.volume_m3).toBe(0.3);
  });

  it('usa espessura padrao de 2cm para Deck quando nao vier informada', () => {
    const item = normalizeWoodQuoteItemForPdf({
      product_name: 'Deck Cumaru',
      material: 'Cumaru',
      quantity: 12,
      unit_price: 185,
      total_price: 2220,
      unit: 'm2',
    });

    expect(item.quantity).toBe(12);
    expect(item.unit).toBe('m2');
    expect(item.height).toBe(2);
    expect(item.volume_m3).toBe(0.24);
  });

  it('nao habilita coluna ou total m3 para orcamento sem DOF', () => {
    const items = [
      normalizeWoodQuoteItemForPdf({
        product_name: 'Deck Cumaru',
        code: 'SKU-DECK-CUMARU-MUITO-LONGO-PARA-PDF-SEM-DOF',
        material: 'Cumaru',
        quantity: 12,
        unit_price: 185,
        total_price: 2220,
        unit: 'm2',
      }),
      normalizeWoodQuoteItemForPdf({
        product_name: 'Parafuso',
        code: 'PARAFUSO-ZINCADO-5X60-CAIXA-COM-SKU-LONGO',
        quantity: 1,
        unit_price: 45,
        total_price: 45,
        unit: 'cx',
      }),
    ];

    expect(items.some(hasDofTracking)).toBe(false);
    expect(shouldShowDofVolumeColumns(items)).toBe(false);
    expect(getTotalDofVolumeM3ForPdf(items)).toBe(0);
  });

  it('habilita coluna e total m3 quando pelo menos um item exige DOF', () => {
    const items = [
      normalizeWoodQuoteItemForPdf({
        product_name: 'Prancha Cumaru',
        code: 'PRANCHA-CUMARU-DOF-LOTE-AZUL-SKU-LONGO',
        material: 'Cumaru',
        length: 3,
        width: 10,
        height: 5,
        dof_required: true,
        dof_number: 'DOF-E2E-001',
        dof_color_tag: 'azul',
        quantity: 10,
        unit_price: 120,
        total_price: 1200,
        unit: 'pc',
      }),
      normalizeWoodQuoteItemForPdf({
        product_name: 'Cola PU',
        code: 'COLA-PU-SEM-DOF',
        quantity: 2,
        unit_price: 30,
        total_price: 60,
        unit: 'un',
      }),
    ];

    expect(shouldShowDofVolumeColumns(items)).toBe(true);
    expect(getTotalDofVolumeM3ForPdf(items)).toBeCloseTo(0.15, 6);
    expect(getDofColorLabelForPdf(items[0])).toBe('azul');
  });
});
