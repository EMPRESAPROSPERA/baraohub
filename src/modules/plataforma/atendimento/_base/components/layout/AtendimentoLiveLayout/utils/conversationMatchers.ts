/**
 * Utilitários para encontrar conversas por diferentes identificadores
 */
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

/**
 * Normaliza string para comparação
 */
const normalize = (v?: string | null): string => (v || '').trim();

/**
 * Normaliza JID para comparação (remove sufixos do WhatsApp)
 */
const normalizeJid = (jid?: string | null): string => {
  if (!jid) return '';
  // Remover sufixos comuns do WhatsApp (@s.whatsapp.net, @g.us, etc)
  const parts = jid.split('@');
  return parts[0].toLowerCase().trim();
};

/**
 * Busca conversa por conversationId (mais preciso)
 */
export const matchByConversationId = (
  conversations: ChatConversation[],
  conversationId: string
): ChatConversation | undefined => {
  const found = conversations.find(c => c.id === conversationId);
  
  if (!found) {
    console.log('⚠️ [matchByConversationId] Não encontrado por ID:', {
      conversationId,
      totalConversations: conversations.length,
      availableIds: conversations.slice(0, 5).map(c => c.id)
    });
  } else {
    console.log('✅ [matchByConversationId] Encontrado por ID:', found.id);
  }
  
  return found;
};

/**
 * Busca conversa por LID + instância
 */
export const matchByLid = (
  conversations: ChatConversation[],
  lid: string,
  instance: string
): ChatConversation | undefined => {
  const found = conversations.find(c => {
    const cInstance = normalize(c.wa_instance_name || (c as unknown).whatsapp_instance_name);
    const cLid = normalize((c as unknown).wa_remote_lid || (c as unknown).remote_lid);
    return cInstance === normalize(instance) && cLid === normalize(lid);
  });
  
  if (!found) {
    console.log('⚠️ [matchByLid] Não encontrado:', { lid, instance, totalConversations: conversations.length });
  }
  
  return found;
};

/**
 * Busca conversa por JID + instância (fallback para JID apenas)
 */
export const matchByJid = (
  conversations: ChatConversation[],
  jid: string,
  instance: string
): ChatConversation | undefined => {
  const searchJid = normalizeJid(jid);
  const searchInstance = normalize(instance).toLowerCase();
  
  // Tentar buscar por JID + instância (mais preciso)
  const byExact = conversations.find(c => {
    const cInstance = normalize(c.wa_instance_name || (c as unknown).whatsapp_instance_name).toLowerCase();
    const cJid = normalizeJid(c.wa_remote_jid || (c as unknown).remote_jid);
    return cInstance === searchInstance && cJid === searchJid;
  });
  
  if (byExact) {
    console.log('✅ [matchByJid] Encontrado por JID + instância:', byExact.id);
    return byExact;
  }
  
  // Fallback: buscar apenas por JID (normalizado)
  const byJidOnly = conversations.find(c => {
    const cJid = normalizeJid(c.wa_remote_jid || (c as unknown).remote_jid);
    return cJid === searchJid;
  });
  
  if (byJidOnly) {
    console.log('✅ [matchByJid] Encontrado apenas por JID (sem instância):', byJidOnly.id);
  } else {
    console.log('⚠️ [matchByJid] Não encontrado:', { 
      jid, 
      normalizedJid: searchJid,
      instance, 
      totalConversations: conversations.length 
    });
  }
  
  return byJidOnly;
};

/**
 * Encontra conversa usando múltiplos identificadores com fallbacks
 */
export const findConversation = (
  conversations: ChatConversation[],
  selection: {
    conversationId?: string;
    lid?: string;
    jid?: string;
    instance: string;
  }
): ChatConversation | null => {
  // Prioridade 1: Buscar por conversationId (mais preciso e único)
  if (selection.conversationId) {
    const byId = matchByConversationId(conversations, selection.conversationId);
    if (byId) return byId;
  }
  
  // Prioridade 2: Buscar por LID + instância
  if (selection.lid) {
    const byLid = matchByLid(conversations, selection.lid, selection.instance);
    if (byLid) return byLid;
  }
  
  // Prioridade 3: Buscar por JID + instância (com fallback)
  if (selection.jid) {
    const byJid = matchByJid(conversations, selection.jid, selection.instance);
    if (byJid) return byJid;
  }
  
  return null;
};


