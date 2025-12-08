/**
 * Hook para mensagens de uma conversa - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { MessageService, ConversationMessage } from '../services/messageService';

export const useConversationMessages = (conversationId: string) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['conversation-messages', conversationId],
    queryFn: async () => {
      console.log('🔍 Carregando mensagens para conversa:', conversationId);
      
      const messages = await MessageService.getConversationMessages(conversationId);
      
      console.log(`✅ Mensagens carregadas: ${messages.length}`);
      return messages;
    },
    enabled: !!conversationId,
  });

  // Real-time subscriptions para mensagens
  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`conversation-messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations_messages',
          filter: `sys_conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('🔄 Mensagem atualizada:', payload);
          queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return query;
};

