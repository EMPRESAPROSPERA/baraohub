import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

export interface QuotationPDFData {
  quotation_id: string;
  quotation_number: string;
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  customer_address?: string;
  created_at: string;
  total: number;
  subtotal?: number;
  discount?: number;
  payment_terms?: string;
  valid_until?: string;
  items: Array<{
    product_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    unit?: string;
  }>;
  company_name?: string;
  company_cnpj?: string;
  company_logo_url?: string;
}

export function useGenerateQuotationPDF(companyId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (quoteId: string): Promise<QuotationPDFData> => {
      if (!companyId) throw new Error('Empresa não identificada');

      // Fetch quote (view exposes quote_number, not document_number)
      const { data: quote, error: quoteError } = await supabase
        .from(TABLES.PROPOSALS)
        .select('*')
        .eq('id', quoteId)
        .eq('hub_company_id', companyId)
        .single();

      if (quoteError || !quote) throw new Error('Orçamento não encontrado');

      // Hydrate via SalesRepository to reuse the same payload that already works
      // inside the quotation modal (items, customer address, totals, etc.)
      const { SalesRepository } = await import('@/modules/comercial/vendas/shared/repositories/SalesRepository');
      let hydrated: any = null;
      try {
        hydrated = await SalesRepository.getById(quoteId, companyId);
      } catch (e) {
        console.warn('[useGenerateQuotationPDF] Hidratação falhou, usando dados da view.', e);
      }

      const baseQuote: any = hydrated || quote;
      const existingNumber: string | null =
        (hydrated?.number as string | undefined) ||
        (quote.quote_number as string | undefined) ||
        (quote.document_number as string | undefined) ||
        null;

      // If quotation number already exists, return it without calling the RPC
      if (existingNumber) {
        return {
          quotation_id: quoteId,
          quotation_number: existingNumber,
          customer_name: baseQuote.customer_name || '',
          customer_email: baseQuote.customer_email,
          customer_phone: baseQuote.customer_phone,
          customer_address: baseQuote.customer_address,
          created_at: baseQuote.created_at,
          total: baseQuote.total || quote.amount_total || 0,
          subtotal: baseQuote.gross_amount ?? quote.amount_total,
          discount: baseQuote.discount_amount ?? quote.amount_discount,
          payment_terms: baseQuote.payment_terms,
          valid_until: baseQuote.valid_until,
          items: baseQuote.quote_items || [],
        };
      }

      // Generate new quotation number via RPC
      const { data: newNumber, error: rpcError } = await supabase.rpc(
        'fn_generate_next_quotation_number',
        {
          p_hub_company_id: companyId,
        }
      );

      if (rpcError || !newNumber) {
        throw new Error(`Erro ao gerar número de documento: ${rpcError?.message}`);
      }

      // Persist on the updatable view (vw_mod_crm_proposals → mod_crm_quotes.quote_number)
      const { error: updateError } = await supabase
        .from(TABLES.PROPOSALS)
        .update({
          quote_number: newNumber,
        })
        .eq('id', quoteId)
        .eq('hub_company_id', companyId);

      if (updateError) {
        console.warn('[useGenerateQuotationPDF] Falha ao salvar quote_number, prosseguindo com número gerado:', updateError.message);
      }

      // Fetch company data for PDF header
      const { data: company } = await supabase
        .from('vw_core_hub_companies')
        .select('name, cnpj, metadata')
        .eq('id', companyId)
        .single();

      return {
        quotation_id: quoteId,
        quotation_number: newNumber as string,
        customer_name: baseQuote.customer_name || '',
        customer_email: baseQuote.customer_email,
        customer_phone: baseQuote.customer_phone,
        customer_address: baseQuote.customer_address,
        created_at: baseQuote.created_at,
        total: baseQuote.total || quote.amount_total || 0,
        subtotal: baseQuote.gross_amount ?? quote.amount_total,
        discount: baseQuote.discount_amount ?? quote.amount_discount,
        payment_terms: baseQuote.payment_terms,
        valid_until: baseQuote.valid_until,
        items: baseQuote.quote_items || [],
        company_name: company?.name,
        company_cnpj: company?.cnpj,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
    onError: (error: unknown) => {
      console.error('Erro ao gerar PDF:', error);
      throw error;
    },
  });
}
