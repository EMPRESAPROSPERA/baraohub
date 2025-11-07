import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useConversationSummary = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, summary }: { conversationId: string; summary: string }) => {
      console.log(`📝 Atualizando resumo da conversa ${conversationId}`);
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          summary,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select();

      if (error) {
        console.error('❌ Erro ao atualizar resumo:', error);
        throw error;
      }

      console.log('✅ Resumo atualizado com sucesso:', data);
      return data;
    },
    onSuccess: (data, variables) => {
      console.log('🎉 Resumo da conversa atualizado:', variables);
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['conversation', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      
      toast.success('Resumo da conversa atualizado!');
    },
    onError: (error) => {
      console.error('❌ Erro ao atualizar resumo:', error);
      toast.error('Erro ao atualizar resumo da conversa');
    },
  });
};
