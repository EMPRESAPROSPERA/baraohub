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

/**
 * Mapeia os dados da tabela do banco para a interface ConversationMessage
 */
function mapMessageData(row: any): ConversationMessage {
  return {
    sys_id: row.id,
    sys_conversation_id: row.conversation_id,
    msg_content: row.content || '',
    sender_type: (row.sender_type || (row.is_from_me ? 'agent' : 'client')) as 'client' | 'agent',
    sender_name: row.sender_name || null,
    sender_is_agent: row.sender_is_agent !== undefined ? row.sender_is_agent : (row.is_from_me || false),
    ts_message: row.ts_message || row.created_at || new Date().toISOString(),
    ts_created: row.created_at || new Date().toISOString(),
    ts_read: row.ts_read || null,
    delivery_channel: 'whatsapp',
    msg_type: row.message_type || 'text',
    msg_attachments: row.metadata?.attachments || null,
    wa_timestamp: row.wa_timestamp || null,
    wa_message_id: row.whatsapp_message_id || null,
  };
}

export class MessageService {
  /**
   * Buscar mensagens de uma conversa
   */
  static async getConversationMessages(conversationId: string): Promise<ConversationMessage[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('ts_message', { ascending: true });

    if (error) {
      console.error('Erro ao buscar mensagens:', error);
      return [];
    }

    // Mapear dados da tabela para a interface ConversationMessage
    return data?.map(mapMessageData) || [];
  }

  /**
   * Enviar mensagem
   */
  static async sendMessage(params: SendMessageParams): Promise<ConversationMessage | null> {
    const { conversationId, message, senderType = 'agent', attachments } = params;

    const messageData = {
      conversation_id: conversationId,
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
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .insert(messageData)
      .select()
      .single();

    if (error) {
      console.error('Erro ao enviar mensagem:', error);
      return null;
    }

    // Atualizar último contato da conversa
    await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({ 
        last_message_at: new Date().toISOString(),
        last_message: message.trim(),
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    // Mapear dados retornados para a interface
    return data ? mapMessageData(data) : null;
  }

  /**
   * Marcar mensagem como lida
   */
  static async markMessageAsRead(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .update({ 
        ts_read: new Date().toISOString()
      })
      .eq('id', messageId);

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
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .update({ 
        ts_read: new Date().toISOString()
      })
      .eq('conversation_id', conversationId)
      .is('ts_read', null);

    if (error) {
      console.error('Erro ao marcar conversa como lida:', error);
      return false;
    }

    return true;
  }
}

