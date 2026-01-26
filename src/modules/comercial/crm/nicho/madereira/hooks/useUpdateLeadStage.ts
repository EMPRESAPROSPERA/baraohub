/**
 * Hook para atualizar o stage de um lead/deal comercial
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface UpdateLeadStageParams {
  leadId: string;
  stage: string;
}

export const useUpdateLeadStage = () => {
  const queryClient = useQueryClient();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async ({ leadId, stage }: UpdateLeadStageParams) => {
      console.log('[useUpdateLeadStage] 🔄 Atualizando stage do lead:', { leadId, stage });

      const { data, error } = await supabase
        .from('vw_mod_comercial_crm_deals')
        .update({ 
          stage,
          updated_at: new Date().toISOString()
        })
        .eq('id', leadId)
        .select()
        .single();

      if (error) {
        console.error('[useUpdateLeadStage] ❌ Erro ao atualizar stage:', error);
        throw error;
      }

      console.log('[useUpdateLeadStage] ✅ Stage atualizado com sucesso');
      return data;
    },
    onSuccess: () => {
      // Invalidar queries relacionadas para refetch automático
      queryClient.invalidateQueries({ queryKey: ['commercial-leads'] });
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    },
    onError: (error) => {
      console.error('[useUpdateLeadStage] ❌ Erro na mutation:', error);
    }
  });
};
