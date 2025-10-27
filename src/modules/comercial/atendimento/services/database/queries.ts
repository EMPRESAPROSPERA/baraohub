/**
 * Queries Centralizadas do Módulo de Atendimento
 * 
 * Este arquivo centraliza todas as queries do módulo de atendimento,
 * facilitando manutenção e reutilização.
 */

import { supabase } from './supabaseClient';

/**
 * CONVERSAS
 */
export const conversationQueries = {
  /**
   * Busca todas as conversas
   */
  getAll: async () => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .order('last_message_at', { ascending: false });
  },

  /**
   * Busca conversas por status
   */
  getByStatus: async (status: string) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .eq('status', status)
      .order('last_message_at', { ascending: false });
  },

  /**
   * Busca conversas por instância
   */
  getByInstance: async (instanceName: string) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .eq('wa_instance_name', instanceName)
      .order('last_message_at', { ascending: false });
  },

  /**
   * Busca uma conversa por ID
   */
  getById: async (id: string) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .eq('id', id)
      .single();
  },

  /**
   * Atualiza uma conversa
   */
  update: async (id: string, data: any) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .update(data)
      .eq('id', id)
      .select()
      .single();
  }
};

/**
 * MENSAGENS
 */
export const messageQueries = {
  /**
   * Busca mensagens de uma conversa
   */
  getByConversation: async (conversationId: string) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('wa_timestamp', { ascending: true, nullsFirst: false })
      .order('timestamp', { ascending: true });
  },

  /**
   * Insere uma nova mensagem
   */
  insert: async (message: any) => {
    return await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .insert([message])
      .select()
      .single();
  }
};

/**
 * INSTÂNCIAS WHATSAPP
 */
export const instanceQueries = {
  /**
   * Busca todas as instâncias ativas
   */
  getActive: async () => {
    return await supabase
      .from('mod_comercial_atendimento_whatsapp_instances')
      .select('*')
      .eq('is_active', true);
  },

  /**
   * Busca uma instância por nome
   */
  getByName: async (name: string) => {
    return await supabase
      .from('mod_comercial_atendimento_whatsapp_instances')
      .select('*')
      .eq('instance_name', name)
      .single();
  }
};

/**
 * ATRIBUIÇÕES DE VENDEDORES
 */
export const assignmentQueries = {
  /**
   * Busca atribuições de um vendedor
   */
  getBySeller: async (sellerId: string) => {
    return await supabase
      .from('seller_assignments')
      .select('*')
      .eq('seller_id', sellerId);
  }
};

/**
 * SUBSCRIPTIONS REALTIME
 */
export const subscriptions = {
  /**
   * Subscribe a mudanças em conversas
   */
  subscribeToConversations: (callback: (payload: any) => void) => {
    return supabase
      .channel('conversations-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations'
      }, callback)
      .subscribe();
  },

  /**
   * Subscribe a mudanças em mensagens de uma conversa
   */
  subscribeToMessages: (conversationId: string, callback: (payload: any) => void) => {
    return supabase
      .channel(`messages-${conversationId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations_messages',
        filter: `conversation_id=eq.${conversationId}`
      }, callback)
      .subscribe();
  }
};



