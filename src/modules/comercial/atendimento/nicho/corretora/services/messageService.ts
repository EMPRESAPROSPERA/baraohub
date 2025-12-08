/**
 * Serviço de Mensagens - Adaptado para padrão hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { supabase } from '@/integrations/supabase/client';

export interface ConversationMessage {
  sys_id: string;
  sys_conversation_id: string;
  msg_content: string;
  sender_type: 'client' | 'agent';
  sender_name: string | null;
  sender_is_agent: boolean;
  ts_message: string;
  ts_created: string;
  ts_read: string | null;
  delivery_channel: string;
  msg_type: string;
  msg_attachments: any;
  wa_timestamp: number | null;
  wa_message_id: string | null;
}

export interface SendMessageParams {
  conversationId: string;
  message: string;
  senderType?: 'client' | 'agent';
  attachments?: any;
}

export class MessageService {
  /**
   * Buscar mensagens de uma conversa
   */
  static async getConversationMessages(conversationId: string): Promise<ConversationMessage[]> {
    const { data, error } = await supabase
      .from('chat_conversations_messages')
      .select('*')
      .eq('sys_conversation_id', conversationId)
      .order('ts_message', { ascending: true });

    if (error) {
      console.error('Erro ao buscar mensagens:', error);
      return [];
    }

    return data as ConversationMessage[];
  }

  /**
   * Enviar mensagem
   */
  static async sendMessage(params: SendMessageParams): Promise<ConversationMessage | null> {
    const { conversationId, message, senderType = 'agent', attachments } = params;

    const messageData = {
      sys_conversation_id: conversationId,
      msg_content: message.trim(),
      sender_type: senderType,
      sender_is_agent: senderType === 'agent',
      ts_message: new Date().toISOString(),
      ts_created: new Date().toISOString(),
      delivery_channel: senderType === 'agent' ? 'system' : 'whatsapp',
      msg_type: 'text',
      msg_attachments: attachments ? JSON.stringify(attachments) : null
    };

    const { data, error } = await supabase
      .from('chat_conversations_messages')
      .insert(messageData)
      .select()
      .single();

    if (error) {
      console.error('Erro ao enviar mensagem:', error);
      return null;
    }

    // Atualizar último contato da conversa
    await supabase
      .from('chat_conversations')
      .update({ 
        conv_last_contact_at: new Date().toISOString(),
        conv_last_message: message.trim(),
        conv_last_message_at: new Date().toISOString(),
        conv_updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    return data as ConversationMessage;
  }

  /**
   * Marcar mensagem como lida
   */
  static async markMessageAsRead(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('chat_conversations_messages')
      .update({ 
        ts_read: new Date().toISOString()
      })
      .eq('sys_id', messageId);

    if (error) {
      console.error('Erro ao marcar mensagem como lida:', error);
      return false;
    }

    return true;
  }

  /**
   * Marcar todas as mensagens de uma conversa como lidas
   */
  static async markConversationAsRead(conversationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('chat_conversations_messages')
      .update({ 
        ts_read: new Date().toISOString()
      })
      .eq('sys_conversation_id', conversationId)
      .is('ts_read', null);

    if (error) {
      console.error('Erro ao marcar conversa como lida:', error);
      return false;
    }

    return true;
  }
}

