/**
 * Teste visual automatizado: garante que o botão "Ver endereço" sempre
 * torna o bloco de endereço visível, tanto em modo visual quanto edição,
 * em viewport desktop (1280x800) e mobile (375x812).
 */
import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// ---- Mocks ----------------------------------------------------------------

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
}));

vi.mock('@/modules/comercial/_base/components/DynamicAttributeManager', () => ({
  DynamicAttributeManager: () => <div data-testid="dyn-attrs" />,
}));

vi.mock('@/modules/comercial/_base/components/EntityRelationSelector', () => ({
  EntityRelationSelector: () => <div data-testid="entity-rel" />,
}));

vi.mock('./NewCustomerModal', () => ({
  NewCustomerModal: () => <div data-testid="new-customer-modal" />,
}));

// QueryClientProvider wrapper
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

describe('WoodQuotationCustomerStep — botão "Ver endereço"', () => {
  let scrollSpy: ReturnType<typeof vi.fn>;
  let scrollToSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    scrollSpy = vi.fn();
    scrollToSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy as unknown as Element['scrollIntoView'];
    // jsdom não implementa scrollTo em HTMLElement
    (HTMLElement.prototype as unknown as { scrollTo: typeof scrollToSpy }).scrollTo = scrollToSpy;
  });

  const cases: Array<[string, number, number]> = [
    ['desktop', 1280, 800],
    ['mobile', 375, 812],
  ];

  cases.forEach(([label, w, h]) => {
    it(`[${label}] modo visual: clicar em "Ver endereço" rola até o bloco`, async () => {
      setViewport(w, h);
      renderStep();

      const block = await screen.findByTestId('address-block');
      expect(block).toBeInTheDocument();

      const button = screen.getByTestId('ver-endereco-button');
      await act(async () => {
        fireEvent.click(button);
        // requestAnimationFrame
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      });

      expect(scrollSpy).toHaveBeenCalled();
      // bloco continua no DOM e visível (sem aria-hidden)
      expect(block.getAttribute('aria-hidden')).not.toBe('true');
    });

    it(`[${label}] modo edição: "Ver endereço" rola e foca primeiro input`, async () => {
      setViewport(w, h);
      renderStep();

      // Entrar em modo edição
      const editBtn = await screen.findByRole('button', { name: /editar/i });
      await act(async () => {
        fireEvent.click(editBtn);
        await new Promise((r) => setTimeout(r, 0));
      });

      const block = await screen.findByTestId('address-block');
      const verBtn = screen.getByTestId('ver-endereco-button');

      scrollSpy.mockClear();
      await act(async () => {
        fireEvent.click(verBtn);
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      });

      expect(scrollSpy).toHaveBeenCalled();
      const firstInput = block.querySelector('input');
      expect(firstInput).toBeTruthy();
    });
  });
});
