import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

export const useAssumeConversation = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      if (!user) throw new Error('Usuário não autenticado');

      console.log(`🤖➡️👨‍💼 Assumindo conversa ${conversationId} (IA → Vendedor)...`);
      
      const { data, error } = await supabase.rpc('assume_conversation', {
        p_conversation_id: conversationId,
        p_user_id: user.id
      });

      if (error) {
        console.error('❌ Erro ao assumir conversa:', error);
        throw error;
      }

      console.log('✅ Conversa assumida com sucesso:', data);
      return data;
    },
    onSuccess: (data, conversationId) => {
      console.log('🎉 Conversa assumida com sucesso:', data);
      
      // Invalidar TODAS as queries de conversas para atualizar as abas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['pos-venda-conversations'] });
      
      // Invalidar queries relacionadas à conversa específica
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations-paginated'] });
      
      toast.success('Conversa assumida! IA desativada e conversa atribuída.');
    },
    onError: (error) => {
      console.error('❌ Erro ao assumir conversa:', error);
      toast.error('Erro ao assumir conversa');
    }
  });
};