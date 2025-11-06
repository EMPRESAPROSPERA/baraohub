import { supabase } from '@/integrations/supabase/client';
import { ConversationMessage, SendMessageParams } from '../types';

export class MessageService {
  /**
   * Buscar mensagens de uma conversa
   */
  static async getConversationMessages(conversationId: string): Promise<ConversationMessage[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('timestamp', { ascending: true });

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
      conversation_id: conversationId,
      message: message.trim(),
      sender_type: senderType,
      timestamp: new Date().toISOString(),
      created_at: new Date().toISOString(),
      attachments: attachments ? JSON.stringify(attachments) : null,
      from_agent: senderType === 'agent',
      sent_via: senderType === 'agent' ? 'system' : 'whatsapp'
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
        last_contact: new Date().toISOString(),
        last_message: message.trim(),
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    return data as ConversationMessage;
  }

  /**
   * Marcar mensagem como lida
   */
  static async markMessageAsRead(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .update({ 
        read_at: new Date().toISOString(),
        is_read: true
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
        read_at: new Date().toISOString(),
        is_read: true
      })
      .eq('conversation_id', conversationId)
      .is('read_at', null);

    if (error) {
      console.error('Erro ao marcar conversa como lida:', error);
      return false;
    }

    return true;
  }

  /**
   * Deletar mensagem
   */
  static async deleteMessage(messageId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .delete()
      .eq('id', messageId);

    if (error) {
      console.error('Erro ao deletar mensagem:', error);
      return false;
    }

    return true;
  }

  /**
   * Buscar mensagens não lidas
   */
  static async getUnreadMessages(conversationId: string): Promise<ConversationMessage[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .is('read_at', null)
      .order('timestamp', { ascending: true });

    if (error) {
      console.error('Erro ao buscar mensagens não lidas:', error);
      return [];
    }

    return data as ConversationMessage[];
  }

  /**
   * Contar mensagens não lidas de uma conversa
   */
  static async countUnreadMessages(conversationId: string): Promise<number> {
    const { count, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*', { count: 'exact', head: true })
      .eq('conversation_id', conversationId)
      .is('read_at', null);

    if (error) {
      console.error('Erro ao contar mensagens não lidas:', error);
      return 0;
    }

    return count || 0;
  }
}
