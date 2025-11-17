import { supabase } from '@/integrations/supabase/client';
import { ChatConversation, ConversationMessage } from '../types';

export class ConversationService {
  /**
   * Buscar conversa por ID
   */
  static async getConversation(id: string): Promise<ChatConversation | null> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:profiles!assigned_to(
          id,
          first_name,
          last_name
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('Erro ao buscar conversa:', error);
      return null;
    }

    return data as ChatConversation;
  }

  /**
   * Buscar conversas por status
   */
  static async getConversationsByStatus(status: string): Promise<ChatConversation[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:profiles!assigned_to(
          id,
          first_name,
          last_name
        )
      `)
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar conversas:', error);
      return [];
    }

    return data as ChatConversation[];
  }

  /**
   * Buscar conversas da fila (não atribuídas)
   */
  static async getQueueConversations(): Promise<ChatConversation[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:profiles!assigned_to(
          id,
          first_name,
          last_name
        )
      `)
      .eq('status', 'aberta')
      .is('assigned_to', null)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar conversas da fila:', error);
      return [];
    }

    return data as ChatConversation[];
  }

  /**
   * Buscar conversas ativas (atribuídas)
   */
  static async getActiveConversations(): Promise<ChatConversation[]> {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:profiles!assigned_to(
          id,
          first_name,
          last_name
        )
      `)
      .eq('status', 'em_atendimento')
      .not('assigned_to', 'is', null)
      .order('last_contact', { ascending: false });

    if (error) {
      console.error('Erro ao buscar conversas ativas:', error);
      return [];
    }

    return data as ChatConversation[];
  }

  /**
   * Atribuir conversa a um usuário
   */
  static async assignConversation(conversationId: string, userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({ 
        assigned_to: userId,
        status: 'em_atendimento',
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao atribuir conversa:', error);
      return false;
    }

    // Log da atribuição
    await supabase
      .from('mod_comercial_atendimento_conversation_logs')
      .insert({
        conversation_id: conversationId,
        action: 'assign',
        user_id: userId,
        details: 'Conversa atribuída ao atendente',
        created_at: new Date().toISOString()
      });

    return true;
  }

  /**
   * Transferir conversa para outro usuário
   */
  static async transferConversation(conversationId: string, newUserId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({ 
        assigned_to: newUserId,
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao transferir conversa:', error);
      return false;
    }

    // Log da transferência
    await supabase
      .from('mod_comercial_atendimento_conversation_logs')
      .insert({
        conversation_id: conversationId,
        action: 'transfer',
        user_id: newUserId,
        details: 'Conversa transferida para outro atendente',
        created_at: new Date().toISOString()
      });

    return true;
  }

  /**
   * Fechar conversa
   */
  static async closeConversation(conversationId: string, reason?: string): Promise<boolean> {
    const { error } = await supabase.rpc('close_conversation', {
      p_conversation_id: conversationId,
      p_reason: reason || 'Fechada pelo atendente'
    });

    if (error) {
      console.error('Erro ao fechar conversa:', error);
      return false;
    }

    return true;
  }

  /**
   * Atualizar último contato da conversa
   */
  static async updateLastContact(conversationId: string): Promise<boolean> {
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({ 
        last_contact: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao atualizar último contato:', error);
      return false;
    }

    return true;
  }
}
