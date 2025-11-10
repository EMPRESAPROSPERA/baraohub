import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCallback } from 'react';
import { useEvolutionAPI } from '@/integrations/evolution';

export const useAssignConversation = () => {
  const queryClient = useQueryClient();

  const invalidateConversationQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
    queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
    queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
  }, [queryClient]);

  return useMutation({
    mutationFn: async ({ conversationId, userId }: { conversationId: string; userId: string }) => {
      const { error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          assigned_to: userId,
          status: 'assigned',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId);

      if (error) throw error;
    },
    onSuccess: () => {
      invalidateConversationQueries();
      toast.success('Conversa atribuída com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atribuir conversa:', error);
      toast.error('Erro ao atribuir conversa');
    }
  });
};

export const useSendMessage = () => {
  const queryClient = useQueryClient();
  const { sendMessage: sendWhatsAppMessage, status } = useEvolutionAPI();

  const invalidateMessageQueries = useCallback((conversationId: string) => {
    queryClient.invalidateQueries({ queryKey: ['conversation-messages', conversationId] });
    queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
    queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
  }, [queryClient]);

  const validateUser = useCallback(async () => {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      throw new Error('Usuário não autenticado');
    }
    return user;
  }, []);

  const getConversation = useCallback(async (conversationId: string) => {
    const { data: conversation, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('channel, client_phone, wa_instance_name, user_id, assigned_to')
      .eq('id', conversationId)
      .single();

    if (error) {
      throw new Error('Conversa não encontrada');
    }
    return conversation;
  }, []);

  const checkPermissions = useCallback((conversation: any, userId: string) => {
    // Permitir para donos da conversa, atribuídos, ou conversas não atribuídas
    return conversation.conv_owner_id === userId || 
           conversation.conv_assigned_to === userId ||
           conversation.conv_assigned_to === null ||
           conversation.conv_status === 'pending';
  }, []);

  const sendWhatsAppMessageSafely = useCallback(async (phone: string, message: string, retries = 2) => {
    if (!sendWhatsAppMessage) {
      console.warn('WhatsApp service not available');
      return { success: false, sentVia: 'whatsapp-unavailable' };
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`📤 Tentativa ${attempt}/${retries} - Enviando via WhatsApp para: ${phone}`);
        
        const response = await sendWhatsAppMessage({
          number: phone,
          text: message,
          instance: undefined as any // Evolution hook preencherá via config interna
        });

        if (response.success) {
          console.log('✅ WhatsApp - Mensagem enviada com sucesso!');
        return {
          success: true,
          sentVia: 'whatsapp',
          messageId: response.id || (response.data as any)?.messageId || null
        };
        } else {
          console.warn(`⚠️ WhatsApp - Falha na tentativa ${attempt}:`, response);
        }
      } catch (error) {
        console.error(`❌ WhatsApp - Erro na tentativa ${attempt}:`, error);
        
        if (attempt === retries) {
          return { success: false, sentVia: 'whatsapp-failed', messageId: null };
        }
        
        // Aguardar antes da próxima tentativa
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }

    return { success: false, sentVia: 'whatsapp-failed', messageId: null };
  }, [sendWhatsAppMessage]);

  const saveMessage = useCallback(async (
    conversationId: string,
    message: string,
    senderType: 'client' | 'agent',
    sentVia: string,
    messageId: string | null
  ) => {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .insert({
        conversation_id: conversationId,
        message,
        sender_type: senderType,
        timestamp: new Date().toISOString(),
        from_agent: senderType === 'agent',
        sent_via: sentVia,
        message_type: 'text',
        message_status: sentVia === 'whatsapp' ? 'sent' : 'stored',
        wa_message_id: messageId
      });

    if (error) {
      throw new Error('Erro ao salvar mensagem no banco de dados');
    }
  }, []);

  const updateConversation = useCallback(async (conversationId: string, message: string) => {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({
        last_message: message,
        last_message_at: new Date().toISOString(),
        last_contact: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.warn('Erro ao atualizar conversa:', error);
    }
  }, []);

  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      message, 
      senderType = 'agent' 
    }: { 
      conversationId: string; 
      message: string; 
      senderType?: 'client' | 'agent';
    }) => {
      // Validate user
      const user = await validateUser();
      
      // Get conversation data
      const conversation = await getConversation(conversationId);
      
      // Check permissions
      if (!checkPermissions(conversation, user.id)) {
        throw new Error('Sem permissão para enviar mensagens nesta conversa');
      }

      let sentVia = 'sistema';
      let whatsappMessageId: string | null = null;

      // Try sending via WhatsApp for agent messages (with retry)
      if (conversation?.conv_channel === 'whatsapp' && senderType === 'agent' && conversation.client_phone) {
        console.log('📱 Iniciando envio WhatsApp para:', conversation.client_phone);
        const whatsappResult = await sendWhatsAppMessageSafely(conversation.client_phone, message, 3);
        sentVia = whatsappResult.sentVia;
        whatsappMessageId = whatsappResult.messageId;
        
        if (whatsappResult.success) {
          console.log('✅ WhatsApp - Envio bem-sucedido!');
        } else {
          console.warn('⚠️ WhatsApp - Falha no envio, mensagem salva apenas no sistema');
        }
      }

      // Save message to database
      await saveMessage(conversationId, message, senderType, sentVia, whatsappMessageId);
      
      // Update conversation
      await updateConversation(conversationId, message);

      return { sentVia, whatsappMessageId };
    },
    onSuccess: (result, variables) => {
      invalidateMessageQueries(variables.conversationId);
      toast.success('Mensagem enviada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao enviar mensagem:', error);
      toast.error(`Erro ao enviar mensagem: ${error.msg_content}`);
    }
  });
};

// Hook para transferência de conversas (somente admins)
export const useTransferConversation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      fromUserId, 
      toUserId 
    }: { 
      conversationId: string; 
      fromUserId: string; 
      toUserId: string; 
    }) => {
      console.log('🔄 Transferring conversation:', { conversationId, fromUserId, toUserId });
      
      // 1. Buscar dados do usuário de destino
      const { data: toUser, error: userError } = await supabase
        .from('core_profiles')
        .select('first_name, last_name')
        .eq('id', toUserId)
        .single();
        
      if (userError) throw new Error(`Erro ao buscar usuário: ${userError.msg_content}`);
      
      const toUserName = `${toUser.first_name} ${toUser.last_name || ''}`.trim();
      
      // 2. Atualizar conversa com nova atribuição
      const { error: updateError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          assigned_to: toUserId,
          status: 'assigned',
          updated_at: new Date().toISOString(),
          tags: [toUserName] // Substituir tags pela nova atribuição
        })
        .eq('id', conversationId);
        
      if (updateError) throw new Error(`Erro ao transferir: ${updateError.msg_content}`);
      
      // 3. Log da transferência
      const { error: logError } = await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert({
          conversation_id: conversationId,
          user_id: fromUserId, // Quem fez a transferência
          action: 'transferred',
          details: `Conversa transferida para ${toUserName} (${toUserId})`
        });
        
      if (logError) console.warn('Erro ao salvar log:', logError);
      
      return { success: true, toUserName };
    },
    onSuccess: (data) => {
      // Invalidar todas as queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      
      toast.success(`Conversa transferida para ${data.toUserName}`);
    },
    onError: (error: Error) => {
      console.error('❌ Erro na transferência:', error);
      toast.error(`Erro na transferência: ${error.msg_content}`);
    }
  });
};