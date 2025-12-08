
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface UpdateClientSituacaoParams {
  clientId: string;
  situacao: string;
}

export const useClientActions = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const updateClientSituacao = useMutation({
    mutationFn: async ({ clientId, situacao }: UpdateClientSituacaoParams) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('clientes_pos_venda')
        .update({ 
          situacao_atual: situacao,
          updated_at: new Date().toISOString()
        })
        .eq('id', clientId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success(`Situação atualizada para ${data.situacao_atual}`);
    },
    onError: (error) => {
      console.error('Erro ao atualizar situação:', error);
      toast.error('Erro ao atualizar situação do cliente');
    },
  });

  return {
    updateClientSituacao,
  };
};
