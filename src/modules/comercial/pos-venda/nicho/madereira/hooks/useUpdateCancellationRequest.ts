
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';
import { useLogAuditAction } from '@/modules/gestao/gestao/gestao/nicho/madereira/hooks/useAuditLogs';

export interface UpdateCancellationData {
  id: string;
  status?: 'pending' | 'reviewing' | 'approved' | 'rejected' | 'completed';
  processing_notes?: string;
  approved_by?: string;
  approved_date?: string;
}

export const useUpdateCancellationRequest = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const logAudit = useLogAuditAction();

  return useMutation({
    mutationFn: async (requestData: UpdateCancellationData) => {
      if (!user) throw new Error('User not authenticated');

      // Buscar dados antigos para log
      const { data: oldData } = await supabase
        .from('cancellation_requests')
        .select('*')
        .eq('id', requestData.id)
        .single();

      const { data, error } = await supabase
        .from('cancellation_requests')
        .update({
          ...requestData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', requestData.id)
        .select()
        .single();

      if (error) throw error;

      // Log da ação
      logAudit.mutate({
        action: 'UPDATE_CANCELLATION',
        module: 'POS_VENDA',
        table_name: 'cancellation_requests',
        record_id: requestData.id,
        old_values: oldData,
        new_values: data,
        metadata: { 
          status_change: `${oldData?.status} → ${data.status}`,
          client_name: data.client_name 
        }
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cancellation-requests'] });
      toast.success('Solicitação atualizada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar solicitação:', error);
      toast.error('Erro ao atualizar solicitação de cancelamento');
    },
  });
};
