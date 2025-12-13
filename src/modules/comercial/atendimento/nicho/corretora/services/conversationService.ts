/**
 * Serviço de Conversas - Adaptado para padrão hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { supabase } from '@/integrations/supabase/client';

export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  conv_status: 'open' | 'pending' | 'assigned' | 'closed' | 'archived' | 'aberta' | 'aguardando' | 'atribuida' | 'ativa' | 'fechada' | 'finalizada' | 'direcionada_crm';
  conv_assigned_to: string | null;
  assigned_to_name?: string;
  conv_channel: string;
  conv_tags: string[] | null;
  conv_last_message: string | null;
  conv_last_contact_at: string;
  conv_last_message_at: string | null;
  conv_owner_id: string;
  conv_created_at: string;
  conv_updated_at: string;
  conv_is_waiting: boolean;
  conv_priority: number;
  conv_queue_position: number | null;
  conv_origin_number: string | null;
  client_id: string | null;
  crm_deal_id: string | null;
  wa_instance_name: string | null;
  wa_remote_jid: string | null;
  crm_moved: boolean;
  crm_moved_at: string | null;
  conv_type: 'direct' | 'group';
  conv_category?: 'normal' | 'crm' | 'pos_venda';
  ai_active?: boolean;
  hub_company_id?: string;
  integration_id: string | null;
  auto_assigned_seller_id: string | null;
  seller_tag: string | null;
}

export class ConversationService {
  /**
   * Buscar conversa por ID com filtro de empresa
   */
  static async getConversation(id: string, companyId?: string): Promise<ChatConversation | null> {
    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:core_profiles!chat_conversations_conv_assigned_to_fkey (
          id,
          first_name,
          last_name
        )
      `)
      .eq('id', id);

    // Aplicar filtro de empresa se fornecido
    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.single();

    if (error) {
      console.error('Erro ao buscar conversa:', error);
      return null;
    }

    return data as ChatConversation;
  }

  /**
   * Buscar conversas por status com filtro de empresa
   */
  static async getConversationsByStatus(status: string, companyId?: string): Promise<ChatConversation[]> {
    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:core_profiles!chat_conversations_conv_assigned_to_fkey (
          id,
          first_name,
          last_name
        )
      `)
      .eq('conv_status', status);

    // Aplicar filtro de empresa se fornecido
    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.order('conv_created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar conversas:', error);
      return [];
    }

    return data as ChatConversation[];
  }

  /**
   * Buscar conversas da fila (não atribuídas) com filtro de empresa
   */
  static async getQueueConversations(companyId?: string): Promise<ChatConversation[]> {
    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:core_profiles!chat_conversations_conv_assigned_to_fkey (
          id,
          first_name,
          last_name
        )
      `)
      .in('conv_status', ['aberta', 'aguardando', 'open', 'pending'])
      .is('conv_assigned_to', null);

    // Aplicar filtro de empresa se fornecido
    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.order('conv_created_at', { ascending: true });

    if (error) {
      console.error('Erro ao buscar conversas da fila:', error);
      return [];
    }

    return data as ChatConversation[];
  }

  /**
   * Buscar conversas ativas (atribuídas) com filtro de empresa
   */
  static async getActiveConversations(companyId?: string): Promise<ChatConversation[]> {
    let query = supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select(`
        *,
        assigned_to_profile:core_profiles!chat_conversations_conv_assigned_to_fkey (
          id,
          first_name,
          last_name
        )
      `)
      .in('conv_status', ['em_atendimento', 'atribuida', 'ativa', 'assigned'])
      .not('conv_assigned_to', 'is', null);

    // Aplicar filtro de empresa se fornecido
    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.order('conv_last_contact_at', { ascending: false });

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
        conv_assigned_to: userId,
        conv_status: 'assigned',
        conv_updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao atribuir conversa:', error);
      return false;
    }

    // Log da atribuição
    await supabase
      .from('conversation_logs')
      .insert({
        conversation_id: conversationId,
        action: 'assigned',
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
        conv_assigned_to: newUserId,
        conv_updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao transferir conversa:', error);
      return false;
    }

    // Log da transferência
    await supabase
      .from('conversation_logs')
      .insert({
        conversation_id: conversationId,
        action: 'transferred',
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
    const { error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update({
        conv_status: 'closed',
        conv_updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao fechar conversa:', error);
      return false;
    }

    // Log do fechamento
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from('conversation_logs')
        .insert({
          conversation_id: conversationId,
          action: 'closed',
          user_id: user.id,
          details: reason || 'Fechada pelo atendente',
          created_at: new Date().toISOString()
        });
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
        conv_last_contact_at: new Date().toISOString(),
        conv_updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) {
      console.error('Erro ao atualizar último contato:', error);
      return false;
    }

    return true;
  }
}

