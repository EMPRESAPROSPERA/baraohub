import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { RejectionData } from '../components/RejectionReasonDialog';
import { notifyN8nQuotationAsync } from '@/modules/comercial/vendas/utils/notifyN8nQuotation';

export function useRejectQuotation(companyId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      quoteId,
      reason,
      notes,
    }: {
      quoteId: string;
      reason: string;
      notes?: string;
    }) => {
      if (!companyId) throw new Error('Empresa não identificada');

      // Update quotation with lost_reason, lost_notes, lost_at, and status = 'lost'
      const { error: updateError } = await supabase
        .from('mod_comercial_orcamentos_propostas')
        .update({
          status: 'lost',
          lost_reason: reason,
          lost_notes: notes || null,
          lost_at: new Date().toISOString(),
        })
        .eq('id', quoteId)
        .eq('hub_company_id', companyId);

      if (updateError) throw new Error(`Erro ao rejeitar orçamento: ${updateError.message}`);

      return quoteId;
    },
    onSuccess: (quoteId, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });

      // Fire-and-forget: fetch quote and notify n8n about rejection
      (async () => {
        const { data: quote } = await supabase
          .from(TABLES.PROPOSALS)
          .select('customer_name, customer_phone, customer_email, total, quote_items')
          .eq('id', quoteId)
          .single();

        if (quote) {
          notifyN8nQuotationAsync({
            quotation_id: quoteId,
            event: 'rejected',
            client_name: quote.customer_name || 'Cliente',
            client_phone: quote.customer_phone,
            client_email: quote.customer_email,
            total_value: quote.total || 0,
            status: 'lost',
            lost_reason: variables.reason,
            lost_notes: variables.notes,
            items: (quote.quote_items || []).map((item: unknown) => ({
              product_name: item.product_name,
              quantity: item.quantity,
              unit_price: item.unit_price,
            })),
          });
        }
      })();
    },
    onError: (error: unknown) => {
      console.error('Erro ao rejeitar orçamento:', error);
      throw error;
    },
  });
}
