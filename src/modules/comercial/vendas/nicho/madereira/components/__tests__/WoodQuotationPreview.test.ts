/**
 * Verifica que `generatePreviewQuotePDF` gera o PDF do orçamento
 * 100% LOCALMENTE, sem nenhuma chamada de rede (fetch / Supabase),
 * funcionando para os 4 perfis: user, manager, admin, superadmin.
 *
 * Estratégia:
 *  - Espia `globalThis.fetch` e o cliente Supabase para garantir que
 *    NENHUM dos dois seja invocado durante a geração do preview.
 *  - Roda o mesmo payload (formato real do GenericReviewStep, com
 *    strings pt-BR "1.234,56" e datas dd/MM/yyyy) sob 4 contextos de
 *    role e valida que o Blob retornado é um PDF válido.
 *
 * O perfil do usuário não muda o caminho de código (a função é pura
 * frontend-only e não consulta RLS), mas o teste roda os 4 cenários
 * para deixar explícito que nenhum deles bate na rede.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mock do cliente Supabase: qualquer acesso faz o teste falhar.
const supabaseSpy = vi.fn(() => {
  throw new Error('Supabase NÃO deve ser chamado durante o preview local');
});
vi.mock('@/integrations/supabase/client', () => ({
  supabase: new Proxy(
    {},
    {
      get: () => supabaseSpy,
    },
  ),
}));

// Import depois dos mocks.
import { generatePreviewQuotePDF } from '../WoodQuotationN8NService';

const ROLES = ['user', 'manager', 'admin', 'superadmin'] as const;

const buildRealisticPayload = () => ({
  // Campos como o GenericReviewStep monta hoje:
  budget_number: 'PREV-001',
  quote_number: 'PREV-001',
  order_number: 'PREVIEW',
  created_at: '27/04/2026', // pt-BR
  valid_until: '04/05/2026',
  delivery_forecast: '10/05/2026',
  payment_conditions: '50% entrada + 50% na entrega',
  payment_terms: '50% entrada + 50% na entrega',
  payment_method: 'Pix',
  notes: 'Entregar no portão lateral',
  total_amount: '3.456,78', // string pt-BR
  total: '3.456,78',
  discount_amount: '0,00',
  seller_name: 'Barão das Madeiras',
  hub_company_id: 'company-xyz',
  customer: {
    name: 'Cliente Teste',
    phone: '(15) 99999-0000',
    email: 'cliente@example.com',
    address: 'Rua das Madeiras, 100',
    neighborhood: 'Centro',
    zip_code: '18000-000',
    city: 'Sorocaba',
    document: '123.456.789-00',
  },
  company: {
    name: 'BARÃO DAS MADEIRAS',
    cnpj: '00.661.616/0001-03',
    address: 'Av. Comendador Pereira Inácio, 2240',
    phone: '(15) 3233-2934',
  },
  payment: { terms: '50% + 50%', method: 'Pix', notes: 'OK', discount: 0 },
  items: [
    {
      product_name: 'Tábua Cedrinho',
      product_code: 'CED-001',
      essence: 'Cedrinho',
      length: 3,
      width: 0.3,
      height: 0.025,
      volume_m3: '0,023', // string já formatada
      quantity: 10,
      price: 250,
      total: 2500,
      unit_price: '250,00', // string pt-BR
      total_price: '2.500,00',
      unit: 'pç',
    },
    {
      product_name: 'Caibro Champagne',
      product_sku: 'CHA-002', // alias product_sku
      wood_essence: 'Champagne', // alias wood_essence
      comprimento: 4, // alias PT
      largura: 0.05,
      altura: 0.05,
      volume: '0,010',
      quantidade: 20, // alias PT
      preco_unitario: '47,84',
      valor_total: '956,78',
      unidade: 'pç',
    },
  ],
});

describe('generatePreviewQuotePDF — preview local sem rede', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  let originalFetch: typeof globalThis.fetch | undefined;

  // Considera "externo" qualquer fetch que NÃO seja para um asset local
  // (a logo Madeireira é importada como módulo Vite e resolvida via fetch
  // interno em ambiente de teste — isso é filesystem, não rede).
  const isExternalUrl = (input: unknown): boolean => {
    const url = typeof input === 'string' ? input : (input as { url?: string })?.url ?? '';
    if (/^https?:\/\//i.test(url)) return true;
    if (/n8n|webhook/i.test(url)) return true;
    return false;
  };

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    fetchSpy = vi.fn(async (input: unknown) => {
      if (isExternalUrl(input)) {
        throw new Error(`Chamada externa proibida durante o preview local: ${String(input)}`);
      }
      // Para assets locais (logo), delega ao fetch original do ambiente.
      return (originalFetch as typeof fetch)(input as RequestInfo);
    });
    // @ts-expect-error sobrescreve fetch global para o teste
    globalThis.fetch = fetchSpy;
    supabaseSpy.mockClear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch as typeof globalThis.fetch;
    vi.restoreAllMocks();
  });

  const expectNoExternalCalls = () => {
    const externalCalls = fetchSpy.mock.calls.filter((c) => isExternalUrl(c[0]));
    expect(externalCalls).toEqual([]);
    expect(supabaseSpy).not.toHaveBeenCalled();
  };

  it.each(ROLES)(
    'gera Blob PDF para perfil "%s" sem chamar webhook/Supabase',
    async (role) => {
      const payload = { ...buildRealisticPayload(), __role: role };

      const blob = await generatePreviewQuotePDF(payload, payload.hub_company_id);

      expectNoExternalCalls();
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toBe('application/pdf');
      expect(blob.size).toBeGreaterThan(500);

      const head = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const bytes = new Uint8Array(reader.result as ArrayBuffer).slice(0, 4);
          resolve(String.fromCharCode(...bytes));
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(blob.slice(0, 4));
      });
      expect(head).toBe('%PDF');
    },
  );

  it('aceita payload com `quote_items` (em vez de `items`)', async () => {
    const base = buildRealisticPayload();
    const payload = { ...base, items: undefined, quote_items: base.items };

    const blob = await generatePreviewQuotePDF(payload);

    expectNoExternalCalls();
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(500);
  });

  it('gera PDF mesmo sem itens (payload mínimo) — não trava em rede', async () => {
    const minimal = {
      customer: { name: 'X' },
      items: [],
      total: 0,
      created_at: new Date().toISOString(),
    };

    const blob = await generatePreviewQuotePDF(minimal);

    expectNoExternalCalls();
    expect(blob.type).toBe('application/pdf');
  });
});
