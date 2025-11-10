/**
 * Serviço para gerenciar contatos do WhatsApp
 * Funções helper para sincronização, histórico e gerenciamento
 */

import { supabase } from '@/integrations/supabase/client';

export interface WhatsAppContact {
  id: string;
  instance_id: string;
  company_id: string;
  ev_id: string;
  ev_remote_jid: string;
  ev_push_name?: string | null;
  ev_profile_pic_url?: string | null;
  ev_instance_id?: string | null;
  ev_is_group: boolean;
  ev_is_saved: boolean;
  ev_type?: string | null;
  ev_created_at?: string | null;
  ev_updated_at?: string | null;
  client_id?: string | null;
  conversation_id?: string | null;
  is_active: boolean;
  deleted_at?: string | null;
  last_seen_at?: string | null;
  import_source: string;
  tags: string[];
  notes?: string | null;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
}

export interface ContactHistoryEntry {
  id: string;
  contact_id: string;
  change_type: 'created' | 'updated' | 'deleted' | 'reactivated';
  old_data?: Record<string, any> | null;
  new_data?: Record<string, any> | null;
  changed_fields?: string[] | null;
  changed_at: string;
  changed_by?: string | null;
}

/**
 * Sincroniza um contato WhatsApp com um cliente do sistema
 */
export async function syncContactWithClient(
  contactId: string,
  clientId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Atualizar contato com referência ao cliente
    const { error: contactError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({ client_id: clientId })
      .eq('id', contactId);

    if (contactError) {
      return { success: false, error: contactError.message };
    }

    // Atualizar cliente com referência ao contato WhatsApp
    const { error: clientError } = await supabase
      .from('mod_comercial_atendimento_clients')
      .update({ 
        whatsapp_contact_id: contactId,
        import_source: 'whatsapp_import',
      })
      .eq('id', clientId);

    if (clientError) {
      console.warn('[contactsService] Erro ao atualizar cliente:', clientError);
      // Não falhar se o cliente não existir ou já tiver sido atualizado
    }

    return { success: true };
  } catch (error: any) {
    console.error('[contactsService] Erro ao sincronizar contato com cliente:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Busca o histórico de mudanças de um contato
 */
export async function getContactHistory(
  contactId: string,
  limit: number = 50
): Promise<{ data: ContactHistoryEntry[] | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts_history')
      .select('*')
      .eq('contact_id', contactId)
      .order('changed_at', { ascending: false })
      .limit(limit);

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as ContactHistoryEntry[] };
  } catch (error: any) {
    console.error('[contactsService] Erro ao buscar histórico:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Reativa um contato que foi marcado como inativo
 */
export async function reactivateContact(
  contactId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({
        is_active: true,
        deleted_at: null,
        last_seen_at: new Date().toISOString(),
      })
      .eq('id', contactId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    console.error('[contactsService] Erro ao reativar contato:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Mescla dois contatos duplicados
 * Mantém o primeiro (contactId1) e move dados relevantes do segundo (contactId2)
 */
export async function mergeContacts(
  contactId1: string,
  contactId2: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Buscar ambos os contatos
    const { data: contacts, error: fetchError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('*')
      .in('id', [contactId1, contactId2]);

    if (fetchError || !contacts || contacts.length !== 2) {
      return { success: false, error: 'Erro ao buscar contatos para mesclar' };
    }

    const contact1 = contacts.find(c => c.id === contactId1);
    const contact2 = contacts.find(c => c.id === contactId2);

    if (!contact1 || !contact2) {
      return { success: false, error: 'Contatos não encontrados' };
    }

    // Mesclar dados: preservar contact1, mas atualizar com informações mais recentes do contact2
    const mergedData: any = {
      // Preservar ev_id do contact1 (é o principal)
      // Atualizar com dados mais recentes do contact2 se aplicável
      ev_remote_jid: contact2.ev_updated_at > contact1.ev_updated_at 
        ? contact2.ev_remote_jid 
        : contact1.ev_remote_jid,
      ev_push_name: contact2.ev_push_name || contact1.ev_push_name,
      ev_profile_pic_url: contact2.ev_profile_pic_url || contact1.ev_profile_pic_url,
      // Combinar tags
      tags: [...new Set([...contact1.tags, ...contact2.tags])],
      // Combinar notas
      notes: [contact1.notes, contact2.notes].filter(Boolean).join('\n\n---\n\n') || null,
      // Mesclar metadata
      metadata: { ...contact1.metadata, ...contact2.metadata },
      // Usar o last_seen_at mais recente
      last_seen_at: contact2.last_seen_at > contact1.last_seen_at 
        ? contact2.last_seen_at 
        : contact1.last_seen_at,
    };

    // Atualizar contact1 com dados mesclados
    const { error: updateError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update(mergedData)
      .eq('id', contactId1);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    // Transferir relacionamentos do contact2 para contact1 (se necessário)
    if (contact2.client_id && !contact1.client_id) {
      await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .update({ client_id: contact2.client_id })
        .eq('id', contactId1);
    }

    if (contact2.conversation_id && !contact1.conversation_id) {
      await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .update({ conversation_id: contact2.conversation_id })
        .eq('id', contactId1);
    }

    // Marcar contact2 como inativo (soft delete)
    const { error: deleteError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
        notes: (contact2.notes || '') + `\n\n[MESCLADO COM CONTATO ${contactId1} EM ${new Date().toISOString()}]`,
      })
      .eq('id', contactId2);

    if (deleteError) {
      console.warn('[contactsService] Erro ao marcar contato mesclado como inativo:', deleteError);
    }

    return { success: true };
  } catch (error: any) {
    console.error('[contactsService] Erro ao mesclar contatos:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Busca contatos de uma instância
 */
export async function getContactsByInstance(
  instanceId: string,
  options: {
    activeOnly?: boolean;
    isGroup?: boolean;
    limit?: number;
    offset?: number;
  } = {}
): Promise<{ data: WhatsAppContact[] | null; error?: string; count?: number }> {
  try {
    let query = supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('*', { count: 'exact' })
      .eq('instance_id', instanceId);

    if (options.activeOnly !== false) {
      query = query.eq('is_active', true);
    }

    if (options.isGroup !== undefined) {
      query = query.eq('ev_is_group', options.isGroup);
    }

    if (options.limit) {
      query = query.limit(options.limit);
    }

    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 50) - 1);
    }

    query = query.order('last_seen_at', { ascending: false, nullsFirst: false })
                 .order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as WhatsAppContact[], count: count || 0 };
  } catch (error: any) {
    console.error('[contactsService] Erro ao buscar contatos:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Reativa todos os contatos inativos de uma instância
 * Útil quando contatos foram marcados como inativos incorretamente
 */
export async function reactivateAllContacts(
  instanceId: string,
  userId: string
): Promise<{ success: boolean; error?: string; count?: number }> {
  try {
    const { data, error, count } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({
        is_active: true,
        deleted_at: null,
      })
      .eq('instance_id', instanceId)
      .eq('is_active', false)
      .select('id');

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, count: count || data?.length || 0 };
  } catch (error: any) {
    console.error('[contactsService] Erro ao reativar contatos:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Busca um contato por ev_id e instance_id
 */
export async function getContactByEvId(
  evId: string,
  instanceId: string
): Promise<{ data: WhatsAppContact | null; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('*')
      .eq('ev_id', evId)
      .eq('instance_id', instanceId)
      .maybeSingle();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: data as WhatsAppContact | null };
  } catch (error: any) {
    console.error('[contactsService] Erro ao buscar contato:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Deleta um contato (soft delete - marca como inativo)
 */
export async function deleteContact(
  contactId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({
        is_active: false,
        deleted_at: new Date().toISOString(),
      })
      .eq('id', contactId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    console.error('[contactsService] Erro ao deletar contato:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deleta permanentemente um contato (hard delete)
 * Use com cautela - isso remove o contato e todo seu histórico
 */
export async function permanentlyDeleteContact(
  contactId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Deletar histórico primeiro (FK CASCADE já faz isso, mas sendo explícito)
    const { error: historyError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts_history')
      .delete()
      .eq('contact_id', contactId);

    if (historyError) {
      console.warn('[contactsService] Aviso ao deletar histórico:', historyError);
    }

    // Deletar contato
    const { error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .delete()
      .eq('id', contactId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error: any) {
    console.error('[contactsService] Erro ao deletar permanentemente contato:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deleta todos os contatos de uma instância (soft delete)
 */
export async function deleteAllContactsFromInstance(
  instanceId: string,
  userId: string
): Promise<{ success: boolean; deletedCount?: number; error?: string }> {
  try {
    const { data: contacts, error: fetchError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('id')
      .eq('instance_id', instanceId)
      .eq('is_active', true);

    if (fetchError) {
      return { success: false, error: fetchError.message };
    }

    if (!contacts || contacts.length === 0) {
      return { success: true, deletedCount: 0 };
    }

    const contactIds = contacts.map(c => c.id);
    const now = new Date().toISOString();

    const { error: updateError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({
        is_active: false,
        deleted_at: now,
      })
      .in('id', contactIds);

    if (updateError) {
      return { success: false, error: updateError.message };
    }

    return { success: true, deletedCount: contacts.length };
  } catch (error: any) {
    console.error('[contactsService] Erro ao deletar todos os contatos:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Deleta permanentemente todos os contatos de uma instância (hard delete)
 * Use com cautela - isso remove todos os contatos e seu histórico
 */
export async function permanentlyDeleteAllContactsFromInstance(
  instanceId: string
): Promise<{ success: boolean; deletedCount?: number; error?: string }> {
  try {
    // Buscar todos os contatos da instância
    const { data: contacts, error: fetchError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .select('id')
      .eq('instance_id', instanceId);

    if (fetchError) {
      return { success: false, error: fetchError.message };
    }

    if (!contacts || contacts.length === 0) {
      return { success: true, deletedCount: 0 };
    }

    const contactIds = contacts.map(c => c.id);

    // Deletar histórico primeiro
    const { error: historyError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts_history')
      .delete()
      .in('contact_id', contactIds);

    if (historyError) {
      console.warn('[contactsService] Aviso ao deletar histórico:', historyError);
    }

    // Deletar contatos (o ON DELETE CASCADE da FK já faz isso quando a instância é deletada,
    // mas esta função permite deletar apenas os contatos sem deletar a instância)
    const { error: deleteError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .delete()
      .eq('instance_id', instanceId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    return { success: true, deletedCount: contacts.length };
  } catch (error: any) {
    console.error('[contactsService] Erro ao deletar permanentemente todos os contatos:', error);
    return { success: false, error: error.message };
  }
}

