/**
 * Hook para assumir conversa - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { ConversationService } from '../services/conversationService';

export const useAssumeConversation = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      if (!user) throw new Error('Usuário não autenticado');

      console.log(`🤖➡️👨‍💼 Assumindo conversa ${conversationId} (IA → Vendedor)...`);
      
      // Tentar usar RPC se existir, senão usar método direto
      const { data: rpcData, error: rpcError } = await supabase.rpc('assume_conversation', {
        p_conversation_id: conversationId,
        p_user_id: user.id
      }).catch(() => ({ data: null, error: { message: 'RPC não disponível' } }));

      if (!rpcError && rpcData) {
        console.log('✅ Conversa assumida via RPC:', rpcData);
        return rpcData;
      }

      // Fallback: usar método direto
      console.log('⚠️ RPC não disponível, usando método direto');
      const success = await ConversationService.assignConversation(conversationId, user.id);

      if (!success) {
        throw new Error('Erro ao assumir conversa');
      }

      return { conversationId, userId: user.id };
    },
    onSuccess: (data, conversationId) => {
      console.log('🎉 Conversa assumida com sucesso:', data);
      
      // Invalidar TODAS as queries de conversas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      // Invalidar queries relacionadas à conversa específica
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
      
      toast({
        title: 'Sucesso',
        description: 'Conversa assumida! IA desativada e conversa atribuída.',
      });
    },
    onError: (error) => {
      console.error('❌ Erro ao assumir conversa:', error);
      toast({
        title: 'Erro',
        description: 'Erro ao assumir conversa',
        variant: 'destructive',
      });
    }
  });
};

