import { describe, expect, it } from 'vitest';
import type { FulfillmentRequirement } from '../types';
import {
  calculateFulfillmentRisks,
  calculateOrderReadiness,
  getManualStatusUpdate,
  getStockRequirementValidationError,
  groupFulfillmentRows,
  isManualStatusAllowed,
  isRequirementReady,
} from './fulfillment';

const base: FulfillmentRequirement = {
  id: 'req-1',
  hubCompanyId: 'company-1',
  planId: 'plan-1',
  orderId: 'order-1',
  orderItemId: 'item-1',
  orderNumber: 'OS-10',
  customerName: 'Cliente',
  itemDescription: 'Mesa',
  requirementType: 'supplier_order',
  status: 'ordered',
  quantityRequired: 1,
  quantityReceived: 0,
  ownerId: null,
  ownerName: null,
  supplierNames: [],
  supplierCount: 0,
  promisedDate: '2026-07-10',
  customerPromisedDate: '2026-07-12',
  expectedDate: null,
  lastFollowUpAt: null,
  nextFollowUpAt: null,
  inspectionRequired: true,
  inspectionStatus: 'pending',
  notes: null,
  partialDeliveryAuthorized: false,
  partialDeliveryReason: null,
  raw: {},
};

describe('fulfillment risk and readiness', () => {
  it('detects overdue, missing supplier, ETA and daily follow-up', () => {
    const risks = calculateFulfillmentRisks(base, new Date('2026-07-13T12:00:00'));
    expect(risks.map((risk) => risk.code)).toEqual([
      'overdue',
      'missing_supplier',
      'missing_eta',
      'missing_follow_up',
    ]);
  });

  it('requires complete supplier receipt and approved inspection even when status is ready', () => {
    expect(isRequirementReady({ ...base, status: 'ready' })).toBe(false);
    expect(
      isRequirementReady({
        ...base,
        status: 'ready',
        inspectionStatus: 'approved',
        quantityReceived: 0.5,
      }),
    ).toBe(false);
    expect(
      isRequirementReady({
        ...base,
        status: 'ready',
        inspectionStatus: 'approved',
        quantityReceived: 1,
      }),
    ).toBe(true);
    expect(
      isRequirementReady({
        ...base,
        status: 'ready',
        inspectionRequired: false,
        inspectionStatus: 'pending',
        quantityReceived: 1,
      }),
    ).toBe(false);
  });

  it('protects supplier receipt and inspection statuses from manual selection', () => {
    expect(isManualStatusAllowed('supplier_order', 'received')).toBe(false);
    expect(isManualStatusAllowed('supplier_order', 'partially_received')).toBe(false);
    expect(isManualStatusAllowed('supplier_order', 'inspection_pending')).toBe(false);
    expect(isManualStatusAllowed('supplier_order', 'ready')).toBe(false);
    expect(isManualStatusAllowed('supplier_order', 'ordered')).toBe(true);
    expect(isManualStatusAllowed('internal_production', 'ready')).toBe(false);
    expect(getManualStatusUpdate('internal_production', 'ready')).toBeUndefined();
    expect(getManualStatusUpdate('internal_production', 'blocked')).toBe('blocked');
  });

  it('requires a catalog item with enough available stock for stock requirements', () => {
    expect(getStockRequirementValidationError('stock', '', 1, 5)).toContain('catálogo');
    expect(getStockRequirementValidationError('stock', 'product-1', 6, 5)).toContain('Saldo insuficiente');
    expect(getStockRequirementValidationError('stock', 'product-1', 5, 5)).toBeNull();
    expect(getStockRequirementValidationError('supplier_order', '', 10, 0)).toBeNull();
  });

  it('expands a multi-supplier requirement once per allocation and preserves unallocated rows', () => {
    const secondRequirement = { ...base, id: 'req-2', itemDescription: 'Cadeira' };
    const groups = groupFulfillmentRows([base, secondRequirement], 'supplier', [
      {
        id: 'allocation-1', requirementId: base.id, supplierId: 'supplier-a', supplierName: 'Fornecedor A',
        purchaseOrderId: null, purchaseOrderItemId: null, quantityAllocated: 0.5, quantityReceived: 0,
        unitCost: null, expectedDate: null, status: 'ordered',
      },
      {
        id: 'allocation-2', requirementId: base.id, supplierId: 'supplier-b', supplierName: 'Fornecedor B',
        purchaseOrderId: null, purchaseOrderItemId: null, quantityAllocated: 0.5, quantityReceived: 0,
        unitCost: null, expectedDate: null, status: 'ordered',
      },
    ]);

    expect(groups.map(([supplier, rows]) => [supplier, rows.length])).toEqual([
      ['Fornecedor A', 1],
      ['Fornecedor B', 1],
      ['Sem fornecedor', 1],
    ]);
    expect(groups[0][1][0].renderKey).toBe('req-1:allocation-1');
  });

  it('consolidates readiness across multiple requirements', () => {
    const ready = {
      ...base,
      status: 'ready' as const,
      inspectionStatus: 'approved' as const,
      quantityReceived: 1,
    };
    expect(calculateOrderReadiness([ready, { ...base, id: 'req-2' }])).toEqual({
      ready: false,
      readyCount: 1,
      total: 2,
      percentage: 50,
    });
  });

  it('does not report risks for completed requirements', () => {
    expect(
      calculateFulfillmentRisks(
        { ...base, status: 'ready', inspectionStatus: 'approved', quantityReceived: 1 },
        new Date('2026-07-13T12:00:00'),
      ),
    ).toEqual([]);
  });
});
