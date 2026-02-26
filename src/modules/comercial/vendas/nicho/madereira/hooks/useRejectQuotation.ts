import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { RejectionData } from '../components/RejectionReasonDialog';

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
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
    onError: (error: any) => {
      console.error('Erro ao rejeitar orçamento:', error);
      throw error;
    },
  });
}
