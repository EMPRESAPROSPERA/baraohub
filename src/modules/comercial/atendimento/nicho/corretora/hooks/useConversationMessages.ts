/**
 * Hook para mensagens de uma conversa - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 * 
 * Implementa subscriptions realtime completas para atualizações automáticas
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ConversationMessage, MessageService } from '../services/messageService';

/**
 * Função auxiliar para mapear dados do banco para ConversationMessage
 * Mantém consistência com MessageService.mapMessageData
 */
function mapMessageFromPayload(payload: unknown): ConversationMessage {
  // Tratar content null, undefined ou string vazia
  let msgContent = payload.content;
  if (msgContent === null || msgContent === undefined || msgContent === '') {
    // Para mensagens de mídia sem texto, usar um placeholder ou o tipo de mídia
    if (payload.message_type && payload.message_type !== 'text') {
      msgContent = `[${payload.message_type}]`;
    } else {
      msgContent = '';
    }
  }

  return {
    sys_id: payload.id,
    sys_conversation_id: payload.conversation_id,
    msg_content: msgContent,
    sender_type: (payload.sender_type || (payload.is_from_me ? 'agent' : 'client')) as 'client' | 'agent',
    sender_name: payload.sender_name || null,
    sender_is_agent: payload.sender_is_agent !== undefined 
      ? payload.sender_is_agent 
      : (payload.is_from_me || false),
    ts_message: payload.ts_message || payload.created_at || new Date().toISOString(),
    ts_created: payload.created_at || new Date().toISOString(),
    ts_read: payload.ts_read || null,
    delivery_channel: 'whatsapp',
    msg_type: payload.message_type || 'text',
    msg_attachments: payload.metadata?.attachments || payload.msg_attachments || null,
    wa_timestamp: payload.wa_timestamp ? Number(payload.wa_timestamp) : null,
    wa_message_id: payload.whatsapp_message_id || null,
  };
}

export const useConversationMessages = (conversationId: string) => {
  const queryClient = useQueryClient();
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const loadedCountRef = useRef<number>(0);

  const query = useQuery({
    queryKey: ['conversation-messages', conversationId],
    queryFn: async () => {
      console.log('🔍 [useConversationMessages] Carregando mensagens para conversa:', conversationId);
      
      // Carregar apenas as 50 últimas mensagens inicialmente
      const limit = 50;
      const messages = await MessageService.getConversationMessages(conversationId, limit);
      
      loadedCountRef.current = messages.length;
      console.log(`✅ [useConversationMessages] Mensagens carregadas: ${messages.length}`);
      return messages;
    },
    enabled: !!conversationId,
  });

  /**
   * Carregar mais mensagens (as anteriores)
   */
  const loadMore = async () => {
    if (!conversationId) return;

    const currentMessages = queryClient.getQueryData<ConversationMessage[]>(
      ['conversation-messages', conversationId]
    ) || [];

    if (currentMessages.length === 0) return 0;

    // Pegar o timestamp da mensagem mais antiga já carregada
    const oldestMessage = currentMessages[0];
    const beforeTimestamp = oldestMessage.ts_message || oldestMessage.ts_created;

    const limit = 50;

    console.log(`📥 [useConversationMessages] Carregando mais mensagens antes de: ${beforeTimestamp}, limit=${limit}`);

    const moreMessages = await MessageService.getConversationMessages(
      conversationId,
      limit,
      beforeTimestamp
    );

    if (moreMessages.length > 0) {
      // Adicionar as novas mensagens no início da lista (mensagens mais antigas)
      queryClient.setQueryData<ConversationMessage[]>(
        ['conversation-messages', conversationId],
        (oldMessages = []) => {
          // Combinar mensagens antigas com novas, mantendo ordem cronológica
          const combined = [...moreMessages, ...oldMessages];
          // Remover duplicatas baseado em sys_id
          const unique = combined.filter((msg, index, self) =>
            index === self.findIndex(m => m.sys_id === msg.sys_id)
          );
          loadedCountRef.current = unique.length;
          console.log(`✅ [useConversationMessages] Total de mensagens após carregar mais: ${unique.length}`);
          return unique;
        }
      );
    }

    return moreMessages.length;
  };

  /**
   * Verificar se há mais mensagens para carregar
   */
  const hasMore = async (): Promise<boolean> => {
    if (!conversationId) return false;

    const currentMessages = queryClient.getQueryData<ConversationMessage[]>(
      ['conversation-messages', conversationId]
    ) || [];

    const totalCount = await MessageService.getConversationMessageCount(conversationId);
    return currentMessages.length < totalCount;
  };

  // Real-time subscriptions para mensagens
  useEffect(() => {
    if (!conversationId) return;

    console.log('📡 [useConversationMessages] Iniciando subscription para conversa:', conversationId);

    // Criar channel único para esta conversa
    const channel = supabase
      .channel(`conversation-messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        async (payload) => {
          console.log('💌 [useConversationMessages] Nova mensagem inserida:', payload.new);
          
          // Mapear a nova mensagem do formato do banco para ConversationMessage
          const newMessage = mapMessageFromPayload(payload.new);

          // Verificar se a mensagem já existe no cache (evitar duplicatas)
          queryClient.setQueryData<ConversationMessage[]>(
            ['conversation-messages', conversationId],
            (oldMessages = []) => {
              // Verificar duplicatas
              const exists = oldMessages.some(msg => msg.sys_id === newMessage.sys_id);
              if (exists) {
                console.log('⚠️ [useConversationMessages] Mensagem já existe no cache, ignorando duplicata:', newMessage.sys_id);
                return oldMessages;
              }

              // Adicionar nova mensagem e manter ordenação por timestamp
              const updatedMessages = [...oldMessages, newMessage].sort((a, b) => {
                const timeA = new Date(a.ts_message || a.ts_created || 0).getTime();
                const timeB = new Date(b.ts_message || b.ts_created || 0).getTime();
                return timeA - timeB;
              });

              console.log(`✅ [useConversationMessages] Cache atualizado: ${updatedMessages.length} mensagens`);
              return updatedMessages;
            }
          );

          // Invalidar conversas para atualizar última mensagem e ordenação
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('✏️ [useConversationMessages] Mensagem atualizada:', payload.new);
          
          // Atualizar mensagem diretamente no cache
          queryClient.setQueryData<ConversationMessage[]>(
            ['conversation-messages', conversationId],
            (oldMessages = []) => {
              const updatedMessages = oldMessages.map(msg => {
                if (msg.sys_id === payload.new.id) {
                  // Recriar mensagem completa para garantir consistência
                  return mapMessageFromPayload(payload.new);
                }
                return msg;
              });

              // Manter ordenação
              return updatedMessages.sort((a, b) => {
                const timeA = new Date(a.ts_message || a.ts_created || 0).getTime();
                const timeB = new Date(b.ts_message || b.ts_created || 0).getTime();
                return timeA - timeB;
              });
            }
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          console.log('🗑️ [useConversationMessages] Mensagem deletada:', payload.old);
          
          // Remover mensagem do cache
          queryClient.setQueryData<ConversationMessage[]>(
            ['conversation-messages', conversationId],
            (oldMessages = []) => {
              return oldMessages.filter(msg => msg.sys_id !== payload.old.id);
            }
          );
        }
      )
      .subscribe((status) => {
        console.log('📡 [useConversationMessages] Status subscription:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ [useConversationMessages] Subscription ativa para conversa:', conversationId);
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ [useConversationMessages] Erro na subscription:', conversationId);
        } else if (status === 'TIMED_OUT') {
          console.warn('⏱️ [useConversationMessages] Subscription timeout, tentando reconectar...');
        } else if (status === 'CLOSED') {
          console.log('🔌 [useConversationMessages] Subscription fechada para conversa:', conversationId);
        }
      });

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        console.log('🔌 [useConversationMessages] Removendo subscription para conversa:', conversationId);
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [conversationId, queryClient]);

  return {
    ...query,
    loadMore,
    hasMore,
  };
};

