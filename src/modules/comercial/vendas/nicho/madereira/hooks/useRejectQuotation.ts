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

      // ✅ FIX (Auditoria pré-go-live): apontar para a view canônica vw_mod_crm_proposals
      // (escreve na tabela física mod_crm.mod_crm_quotes via security_invoker view).
      // Antes apontava para 'mod_comercial_orcamentos_propostas' — tabela legada onde
      // os orçamentos novos NÃO são gravados, fazendo a rejeição falhar silenciosamente.
      const { error: updateError } = await supabase
        .from(TABLES.PROPOSALS)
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
      queryClient.invalidateQueries({ queryKey: ['quotes'] });

      // Fire-and-forget: fetch quote and notify n8n about rejection
      // Nota: vw_mod_crm_proposals NÃO expõe customer_name/phone/email diretamente;
      // os dados do cliente vivem em vw_mod_crm_customers. Fazemos join manual.
      (async () => {
        const { data: quote } = await supabase
          .from(TABLES.PROPOSALS)
          .select('id, customer_id, total, amount_total')
          .eq('id', quoteId)
          .maybeSingle();

        if (!quote) return;

        let customer: { name?: string; phone?: string; email?: string } = {};
        if (quote.customer_id) {
          const { data: c } = await supabase
            .from(TABLES.CRM_CUSTOMERS)
            .select('name, phone, email')
            .eq('id', quote.customer_id)
            .maybeSingle();
          if (c) customer = c;
        }

        const { data: items } = await supabase
          .from(TABLES.CRM_QUOTE_ITEMS)
          .select('product_name, quantity, unit_price')
          .eq('quote_id', quoteId);

        notifyN8nQuotationAsync({
          quotation_id: quoteId,
          event: 'rejected',
          client_name: customer.name || 'Cliente',
          client_phone: customer.phone,
          client_email: customer.email,
          total_value: Number(quote.total ?? quote.amount_total ?? 0),
          status: 'lost',
          lost_reason: variables.reason,
          lost_notes: variables.notes,
          items: (items || []).map((item) => ({
            product_name: item.product_name,
            quantity: item.quantity,
            unit_price: item.unit_price,
          })),
        });
      })();
    },
    onError: (error: unknown) => {
      console.error('Erro ao rejeitar orçamento:', error);
      throw error;
    },
  });
}
