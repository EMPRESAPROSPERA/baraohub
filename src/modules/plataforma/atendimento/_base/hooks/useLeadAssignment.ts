import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useLeadAssignment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          assigned_to: userId, 
          status: 'assigned',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Lead atribuído com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atribuir lead:', error);
      toast.error('Erro ao atribuir lead');
    },
  });
};

