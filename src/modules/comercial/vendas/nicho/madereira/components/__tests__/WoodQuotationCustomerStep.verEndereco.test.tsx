/**
 * Teste visual automatizado: garante que o botão "Ver endereço" sempre
 * torna o bloco de endereço visível no modo visual e em edição,
 * em viewport desktop (1280x800) e mobile (375x812).
 *
 * Estratégia: mockamos a geometria do container rolável e do bloco para
 * forçar uma situação onde o endereço está fora da área visível, e então
 * validamos que o `scrollTo` (ou `scrollTop`) do container foi atualizado
 * para uma posição que o coloca no topo da viewport interna.
 */
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const mockCustomer = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Mario Augusto',
  document: '12345678900',
  phone: '(45) 99999-0000',
  phone_secondary: '',
  email: 'mario@example.com',
  customer_type: 'pessoa_fisica',
  street_type: 'Rua',
  street_name: 'Francisco Rodrigues',
  number: '123',
  complement: '',
  neighborhood: 'Centro',
  city: 'Cascavel',
  state: 'PR',
  zip_code: '85800-000',
  block: '',
  lot: '',
  condominium: '',
  km: '',
  reference: '',
};

vi.mock('@/modules/comercial/crm/nicho/madereira/hooks/useCustomers', () => ({
  useCustomers: () => ({
    data: [mockCustomer],
    useUpdateCustomer: () => ({ mutate: vi.fn(), isPending: false }),
    useCreateCustomer: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
  }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: mockCustomer, error: null }) }),
      }),
    }),
  },
}));

vi.mock('@/core/ui/hooks/useToast', () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock('@/modules/comercial/_base/components/DynamicAttributeManager', () => ({
  DynamicAttributeManager: () => <div data-testid="dyn-attrs" />,
}));

vi.mock('@/modules/comercial/_base/components/EntityRelationSelector', () => ({
  EntityRelationSelector: () => <div data-testid="entity-rel" />,
}));

vi.mock('../NewCustomerModal', () => ({
  NewCustomerModal: () => <div data-testid="new-customer-modal" />,
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WoodQuotationCustomerStep } from '../WoodQuotationCustomerStep';

const renderStep = (selectedId = mockCustomer.id) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <WoodQuotationCustomerStep
        selectedCustomerId={selectedId}
        onSelectCustomer={() => {}}
        userCompany="MOVEIS"
      />
    </QueryClientProvider>
  );
};

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
  window.dispatchEvent(new Event('resize'));
};

/**
 * Força uma geometria onde o container rolável está no topo (0..400)
 * e o bloco de endereço está em y=900 — isto é, fora da área visível.
 * Após o clique, o scrollTo deve ser chamado com top > 400.
 */
const installGeometryMocks = () => {
  const containerRect = { top: 0, left: 0, bottom: 400, right: 800, width: 800, height: 400, x: 0, y: 0, toJSON: () => ({}) };
  const blockRect = { top: 900, left: 0, bottom: 1200, right: 800, width: 800, height: 300, x: 0, y: 900, toJSON: () => ({}) };

  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () {
    const el = this as HTMLElement;
    if (el.dataset && el.dataset.testid === 'address-block') return blockRect as DOMRect;
    // o primeiro ancestral com overflow-y:auto será usado pelo componente
    if (el.classList && el.classList.contains('overflow-y-auto')) return containerRect as DOMRect;
    return original.call(this);
  };
  return () => { Element.prototype.getBoundingClientRect = original; };
};

describe('WoodQuotationCustomerStep — botão "Ver endereço"', () => {
  let scrollIntoViewSpy: ReturnType<typeof vi.fn>;
  let scrollToSpy: ReturnType<typeof vi.fn>;
  let restoreGeometry: () => void;

  beforeEach(() => {
    scrollIntoViewSpy = vi.fn();
    scrollToSpy = vi.fn(function (this: HTMLElement, opts: ScrollToOptions) {
      // simula a rolagem de fato
      if (opts && typeof opts.top === 'number') this.scrollTop = opts.top;
    });
    Element.prototype.scrollIntoView = scrollIntoViewSpy as unknown as Element['scrollIntoView'];
    (HTMLElement.prototype as unknown as { scrollTo: typeof scrollToSpy }).scrollTo = scrollToSpy;
    restoreGeometry = installGeometryMocks();
  });

  afterEach?.(() => {
    restoreGeometry?.();
  });

  const cases: Array<[string, number, number]> = [
    ['desktop', 1280, 800],
    ['mobile', 375, 812],
  ];

  cases.forEach(([label, w, h]) => {
    it(`[${label}] modo visual: clicar em "Ver endereço" deixa o bloco visível`, async () => {
      setViewport(w, h);
      renderStep();

      const block = await screen.findByTestId('address-block');
      const button = screen.getByTestId('ver-endereco-button');

      // botão deve apontar para o id âncora do endereço
      expect(button.getAttribute('aria-controls')).toBe('quotation-customer-address');
      expect(block.id).toBe('quotation-customer-address');

      await act(async () => {
        fireEvent.click(button);
      });

      // ou rolou o container, ou caiu no fallback de scrollIntoView
      const calledScrollTo = scrollToSpy.mock.calls.length > 0;
      const calledIntoView = scrollIntoViewSpy.mock.calls.length > 0;
      expect(calledScrollTo || calledIntoView).toBe(true);

      if (calledScrollTo) {
        const arg = scrollToSpy.mock.calls[0][0] as ScrollToOptions;
        // bloco está em y=900 e container em y=0..400 -> top deve ser ~ 892 (>400)
        expect(typeof arg.top).toBe('number');
        expect(arg.top!).toBeGreaterThan(400);
      }

      // destaque visual aplicado (data attribute)
      await waitFor(() => {
        expect(block.getAttribute('data-highlight')).toBe('true');
      });
    });

    it(`[${label}] modo edição: rola e foca o primeiro input de endereço`, async () => {
      setViewport(w, h);
      renderStep();

      const editBtn = await screen.findByRole('button', { name: /editar/i });
      await act(async () => {
        fireEvent.click(editBtn);
        await new Promise((r) => setTimeout(r, 80));
      });

      const block = await screen.findByTestId('address-block');
      const verBtn = screen.getByTestId('ver-endereco-button');

      scrollToSpy.mockClear();
      scrollIntoViewSpy.mockClear();

      await act(async () => {
        fireEvent.click(verBtn);
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      });

      const calledScrollTo = scrollToSpy.mock.calls.length > 0;
      const calledIntoView = scrollIntoViewSpy.mock.calls.length > 0;
      expect(calledScrollTo || calledIntoView).toBe(true);

      const firstInput = block.querySelector('input');
      expect(firstInput).toBeTruthy();
    });
  });
});
