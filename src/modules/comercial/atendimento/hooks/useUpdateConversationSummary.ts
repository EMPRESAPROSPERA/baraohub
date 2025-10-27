import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useUpdateConversationSummary = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      summary 
    }: { 
      conversationId: string; 
      summary: string;
    }) => {
      const { error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          conversation_summary: summary,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['pos-venda-conversations'] });
      
      toast.success('Contexto da conversa salvo!');
    },
    onError: (error) => {
      console.error('Erro ao salvar contexto:', error);
      toast.error('Erro ao salvar contexto da conversa');
    }
  });
};