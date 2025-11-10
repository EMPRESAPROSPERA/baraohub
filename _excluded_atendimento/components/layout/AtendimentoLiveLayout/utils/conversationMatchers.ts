/**
 * Utilitários para encontrar conversas por diferentes identificadores
 */
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

/**
 * Normaliza string para comparação
 */
const normalize = (v?: string | null): string => (v || '').trim();

/**
 * Busca conversa por conversationId (mais preciso)
 */
export const matchByConversationId = (
  conversations: ChatConversation[],
  conversationId: string
): ChatConversation | undefined => {
  return conversations.find(c => c.id === conversationId);
};

/**
 * Busca conversa por LID + instância
 */
export const matchByLid = (
  conversations: ChatConversation[],
  lid: string,
  instance: string
): ChatConversation | undefined => {
  return conversations.find(c =>
    normalize(c.wa_instance_name) === instance &&
    normalize((c as any).wa_remote_lid) === lid
  );
};

/**
 * Busca conversa por JID + instância (fallback para JID apenas)
 */
export const matchByJid = (
  conversations: ChatConversation[],
  jid: string,
  instance: string
): ChatConversation | undefined => {
  // Tentar buscar por JID + instância (mais preciso)
  const byExact = conversations.find(c =>
    normalize(c.wa_instance_name) === instance &&
    normalize(c.wa_remote_jid) === jid
  );
  
  if (byExact) return byExact;
  
  // Fallback: buscar apenas por JID
  return conversations.find(c => normalize(c.wa_remote_jid) === jid);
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


