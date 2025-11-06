import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ConversationMessage } from './types';

export const useConversationMessages = (conversationId: string | null) => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['conversation-messages', conversationId],
    queryFn: async () => {
      if (!conversationId) {
        console.log('❌ [useConversationMessages] conversationId é null, retornando array vazio');
        return [];
      }
      
      console.log('🔍 [useConversationMessages] Carregando mensagens para conversa:', conversationId);
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('timestamp', { ascending: false })
        .limit(300);

      if (error) {
        console.error('❌ [useConversationMessages] Erro ao carregar mensagens:', error);
        throw error;
      }

      console.log(`✅ [useConversationMessages] ${data?.length || 0} mensagens carregadas para conversa ${conversationId}`);
      
      // Log das primeiras mensagens para debug
      if (data && data.length > 0) {
        console.log('📨 [useConversationMessages] Primeiras mensagens:', data.slice(0, 3).map(msg => ({
          id: msg.id,
          conversation_id: msg.conversation_id,
          message: msg.msg_content?.substring(0, 50) + '...',
          timestamp: msg.timestamp
        })));
      }

      // Reverter ordem para exibir cronologicamente (mais antigas primeiro)
      return (data as ConversationMessage[]).reverse();
    },
    enabled: !!conversationId,
    refetchInterval: 5000,
  });

  useEffect(() => {
    if (!conversationId) return;

    console.log('📡 [useConversationMessages] Iniciando subscription real-time para conversa:', conversationId);

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations_messages',
        filter: `conversation_id=eq.${conversationId}`
      }, () => {
        console.log('🔄 [useConversationMessages] Nova mensagem detectada, invalidando cache para conversa:', conversationId);
        queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
      })
      .subscribe();

    return () => {
      console.log('📡 [useConversationMessages] Removendo subscription para conversa:', conversationId);
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return query;
};
