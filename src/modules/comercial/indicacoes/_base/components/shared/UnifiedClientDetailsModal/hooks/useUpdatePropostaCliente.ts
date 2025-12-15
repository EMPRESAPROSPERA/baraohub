import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { PropostaClienteData } from '@/modules/comercial/indicacoes/_base/types/PropostaClienteData';

export const useUpdatePropostaCliente = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<PropostaClienteData> & { id: string }) => {
      const { id, ...updateData } = data;
      
      const { data: result, error } = await supabase
        .from('dados_proposta_cliente')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
    },
  });
};
