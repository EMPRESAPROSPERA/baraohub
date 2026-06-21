import React, { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BARAO_MADEIRAS_HUB_COMPANY_ID } from '@/modules/operacional/catalogo/nicho/madereira/utils/productRegistrationValidation';
import { useProductMutation } from './useProductMutation';

const mocks = vi.hoisted(() => ({
  upsertProductMock: vi.fn(),
  toastMock: vi.fn(),
}));

vi.mock('@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository', () => ({
  stockRepository: {
    upsertProduct: mocks.upsertProductMock,
  },
}));

vi.mock('@/core/ui/hooks/useToast', () => ({
  useToast: () => ({ toast: mocks.toastMock }),
}));

const MOVEIS_COMPANY_ID = 'f7e8d9c0-1234-5678-9abc-def012345678';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe('useProductMutation guardrails', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.upsertProductMock.mockResolvedValue({ id: 'product-1' });
  });

  it('bloqueia madeira dimensional publicada com stock_quantity antes da sanitizacao', async () => {
    const { result } = renderHook(
      () => useProductMutation(BARAO_MADEIRAS_HUB_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await expect(result.current.mutateAsync({
      status: 'published',
      product_kind: 'madeira_com_dof',
      name: 'Madeira teste',
      is_wood: true,
      dof_required: true,
      species_id: 'species-1',
      length: 3,
      width: 0.15,
      thickness: 0.05,
      uom_code: 'm3',
      stock_quantity: 10,
    })).rejects.toThrow('Madeira dimensional não pode usar stock_quantity');

    expect(mocks.upsertProductMock).not.toHaveBeenCalled();
  });

  it('remove product_kind antes de enviar o payload final para DML', async () => {
    const { result } = renderHook(
      () => useProductMutation(BARAO_MADEIRAS_HUB_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await act(async () => {
      await result.current.mutateAsync({
        status: 'published',
        product_kind: 'chapa_inteira',
        name: 'Chapa inteira teste',
        is_wood: false,
        length: 2.75,
        width: 1.85,
        thickness: 0.018,
        uom_code: 'chapa',
        sale_price: 250,
      });
    });

    expect(mocks.upsertProductMock).toHaveBeenCalledTimes(1);
    const payload = mocks.upsertProductMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.product_kind).toBeUndefined();
    expect(payload.name).toBe('Chapa inteira teste');
  });

  it('permite publicar madeira sem DOF para Madeiras', async () => {
    const { result } = renderHook(
      () => useProductMutation(BARAO_MADEIRAS_HUB_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await act(async () => {
      await result.current.mutateAsync({
        status: 'published',
        product_kind: 'madeira_sem_dof',
        name: 'Madeira sem DOF teste',
        is_wood: true,
        dof_required: false,
        uom_code: 'm3',
        cost_price: 10,
        sale_price: 25,
      });
    });

    expect(mocks.upsertProductMock).toHaveBeenCalledTimes(1);
    const payload = mocks.upsertProductMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.status).toBe('published');
    expect(payload.is_wood).toBe(true);
    expect(payload.dof_required).toBe(false);
    expect(payload.sale_price).toBe(25);
  });

  it('publica atualizando o rascunho quando o payload ja possui id', async () => {
    const { result } = renderHook(
      () => useProductMutation(BARAO_MADEIRAS_HUB_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await act(async () => {
      await result.current.mutateAsync({
        id: 'draft-product-1',
        status: 'published',
        product_kind: 'madeira_sem_dof',
        name: 'Madeira sem DOF teste',
        is_wood: true,
        dof_required: false,
        uom_code: 'm3',
        sale_price: 25,
      });
    });

    expect(mocks.upsertProductMock).toHaveBeenCalledTimes(1);
    expect(mocks.upsertProductMock.mock.calls[0][2]).toBe('draft-product-1');
    const payload = mocks.upsertProductMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.id).toBeUndefined();
    expect(payload.status).toBe('published');
  });

  it('preserva category_id existente como categoria relacional ao editar produto', async () => {
    const { result } = renderHook(
      () => useProductMutation(BARAO_MADEIRAS_HUB_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await act(async () => {
      await result.current.mutateAsync({
        id: 'draft-product-1',
        status: 'published',
        product_kind: 'madeira_com_dof',
        name: 'Madeira com DOF teste',
        is_wood: true,
        dof_required: true,
        species_id: 'species-1',
        category_id: 'category-madeiras',
        uom_code: 'm3',
        sale_price: 25,
      });
    });

    expect(mocks.upsertProductMock).toHaveBeenCalledTimes(1);
    const payload = mocks.upsertProductMock.mock.calls[0][1] as Record<string, unknown>;
    expect(payload.category_id).toBeUndefined();
    expect(payload.categories).toEqual(['category-madeiras']);
  });

  it('nao bloqueia produto comum em empresa Moveis pelo hook', async () => {
    const { result } = renderHook(
      () => useProductMutation(MOVEIS_COMPANY_ID, { showToast: false }),
      { wrapper: createWrapper() }
    );

    await act(async () => {
      await result.current.mutateAsync({
        status: 'published',
        product_kind: 'produto_comum',
        name: 'Produto moveis',
        is_wood: false,
        dof_required: true,
        uom_code: 'm3',
      });
    });

    expect(mocks.upsertProductMock).toHaveBeenCalledTimes(1);
  });
});
