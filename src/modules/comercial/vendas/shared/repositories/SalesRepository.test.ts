import { beforeEach, describe, expect, it, vi } from 'vitest';

const { fromMock } = vi.hoisted(() => ({ fromMock: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

import {
  buildItemInsertPayload,
  SupabaseSalesFallback,
} from './SalesRepository';

function builder(response: Record<string, unknown>) {
  const chain: Record<string, unknown> = {};
  ['select', 'eq', 'in', 'or', 'order', 'range', 'insert', 'update', 'delete'].forEach((method) => {
    chain[method] = vi.fn(() => chain);
  });
  chain.single = vi.fn(async () => response);
  chain.maybeSingle = vi.fn(async () => response);
  chain.then = (resolve: (value: unknown) => unknown) => Promise.resolve(response).then(resolve);
  return chain;
}

const snapshot = {
  schema_version: 1,
  product_id: 'wood-1',
  calculation: { status: 'pending_conversion' },
  beneficiations: [{ code: 'sanded', label: 'Lixado', percentage: 5, amount: 10 }],
};

const persistedItem = {
  id: 'item-1',
  quote_id: 'quote-1',
  product_id: 'wood-1',
  product_name: 'Deck',
  product_code: 'DECK',
  quantity: 2,
  unit_price: 100,
  total_price: 200,
  unit: 'm2',
  description: JSON.stringify({
    dof_number: 'DOF-E2E-001',
    dof_color_tag: 'azul',
  }),
  calc_snapshot: snapshot,
};

const proposal = {
  id: 'quote-1',
  quote_number: 'ORC-1',
  customer_id: null,
  status: 'draft',
  amount_total: 200,
  quote_type: 'wood',
  created_at: '2026-06-04T00:00:00.000Z',
};

describe('SalesRepository item payload', () => {
  beforeEach(() => {
    fromMock.mockReset();
  });

  it('preserves the supplied calc_snapshot for Supabase fallback', () => {
    const payload = buildItemInsertPayload({
      product_id: 'wood-1',
      product_name: 'Deck',
      quantity: 2,
      unit_price: 100,
      total_price: 200,
      unit: 'm2',
      calc_snapshot: snapshot,
    }, 'quote-1');

    expect(payload.calc_snapshot).toBe(snapshot);
    expect(payload.product_id).toBe('wood-1');
  });

  it('maps camelCase productId to product_id for Supabase insert payloads', () => {
    const payload = buildItemInsertPayload({
      productId: 'wood-1',
      productName: 'Deck',
      quantity: 2,
      unit_price: 100,
      total_price: 200,
      unit: 'm2',
    }, 'quote-1');

    expect(payload.product_id).toBe('wood-1');
  });

  it('keeps the legacy furniture enrichment when no snapshot is supplied', () => {
    const payload = buildItemInsertPayload({
      product_name: 'Armário',
      quantity: 1,
      unit_price: 500,
      total_price: 500,
      furniture_finish: 'Freijó',
    }, 'quote-1');

    expect(payload.calc_snapshot).toMatchObject({ furniture_finish: 'Freijó' });
  });

  it('returns persisted items and snapshot after fallback create', async () => {
    fromMock
      .mockReturnValueOnce(builder({ data: proposal, error: null }))
      .mockReturnValueOnce(builder({ error: null }))
      .mockReturnValueOnce(builder({ data: proposal, error: null }))
      .mockReturnValueOnce(builder({ data: [persistedItem], error: null }));

    const result = await SupabaseSalesFallback.create({
      customer_id: '',
      customer_name: 'Cliente',
      status: 'draft',
      total: 200,
      quote_type: 'wood',
      items: [{ ...persistedItem, calc_snapshot: snapshot }],
    } as never, 'company-1');

    expect(result.quote_items).toHaveLength(1);
    expect(result.quote_items[0].calc_snapshot).toEqual(snapshot);
  });

  it('returns persisted items and snapshot after fallback update', async () => {
    fromMock
      .mockReturnValueOnce(builder({ data: proposal, error: null }))
      .mockReturnValueOnce(builder({ error: null }))
      .mockReturnValueOnce(builder({ error: null }))
      .mockReturnValueOnce(builder({ data: proposal, error: null }))
      .mockReturnValueOnce(builder({ data: [persistedItem], error: null }));

    const result = await SupabaseSalesFallback.update('quote-1', {
      total: 200,
      items: [{ ...persistedItem, calc_snapshot: snapshot }],
    } as never, 'company-1');

    expect(result.quote_items[0].calc_snapshot).toEqual(snapshot);
  });

  it('keeps the legacy furniture create return contract unchanged', async () => {
    const furnitureProposal = { ...proposal, quote_type: 'furniture' };
    fromMock.mockReturnValueOnce(builder({ data: furnitureProposal, error: null }));

    const result = await SupabaseSalesFallback.create({
      customer_id: '',
      customer_name: 'Cliente',
      status: 'draft',
      total: 500,
      quote_type: 'furniture',
      items: [],
    } as never, 'company-1');

    expect(result.quote_type).toBe('furniture');
    expect(result.quote_items).toEqual([]);
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('does not apply the furniture discount twice when creating a quote', async () => {
    const furnitureProposal = {
      ...proposal,
      quote_type: 'furniture',
      amount_total: 900,
      amount_discount: 100,
      amount_net: 900,
    };
    const proposalBuilder = builder({ data: furnitureProposal, error: null });
    fromMock.mockReturnValueOnce(proposalBuilder);

    await SupabaseSalesFallback.create({
      customer_id: '',
      total: 900,
      discount_amount: 100,
      quote_type: 'furniture',
      items: [],
    } as never, 'company-1');

    expect(proposalBuilder.insert).toHaveBeenCalledWith(expect.objectContaining({
      amount_total: 900,
      amount_discount: 100,
      amount_net: 900,
    }));
  });

  it('does not apply the furniture discount twice when updating a quote', async () => {
    const furnitureProposal = {
      ...proposal,
      quote_type: 'furniture',
      amount_total: 900,
      amount_discount: 100,
      amount_net: 900,
    };
    const proposalBuilder = builder({ data: furnitureProposal, error: null });
    fromMock.mockReturnValueOnce(proposalBuilder);

    await SupabaseSalesFallback.update('quote-1', {
      total: 900,
      discount_amount: 100,
      quote_type: 'furniture',
    } as never, 'company-1');

    expect(proposalBuilder.update).toHaveBeenCalledWith(expect.objectContaining({
      amount_total: 900,
      amount_discount: 100,
      amount_net: 900,
    }));
  });

  it('returns equivalent snapshot contracts from fallback get and list', async () => {
    fromMock
      .mockReturnValueOnce(builder({ data: proposal, error: null }))
      .mockReturnValueOnce(builder({ data: [persistedItem], error: null }));
    const byId = await SupabaseSalesFallback.getById('quote-1', 'company-1');

    fromMock
      .mockReturnValueOnce(builder({ data: [proposal], error: null, count: 1 }))
      .mockReturnValueOnce(builder({ data: [persistedItem], error: null }));
    const listed = await SupabaseSalesFallback.list({
      companyId: 'company-1',
      type: 'wood',
      page: 1,
      pageSize: 10,
    });

    expect(byId.quote_items[0].calc_snapshot).toEqual(snapshot);
    expect(listed.items[0].quote_items[0].calc_snapshot).toEqual(snapshot);
    expect(byId.quote_items[0].dof_number).toBe('DOF-E2E-001');
    expect(byId.quote_items[0].dof_color_tag).toBe('azul');
    expect(listed.items[0].quote_items[0].dof_number).toBe('DOF-E2E-001');
    expect(listed.items[0].quote_items[0].dof_color_tag).toBe('azul');
  });
});
