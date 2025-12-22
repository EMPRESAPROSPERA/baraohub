import { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";
import { ConversationListItem } from "../types/index";
import { formatPhone } from "./formatters";

/**
 * Formatar timestamp para exibição no chat
 */
export function formatMessageTime(timestamp: string | number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  
  if (messageDate.getTime() === today.getTime()) {
    // Hoje - mostrar apenas hora
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  } else {
    // Outros dias - mostrar data e hora
    return date.toLocaleString('pt-BR', { 
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }
}

/**
 * Verificar se uma mensagem é de mídia
 * Requer mediaUrl para garantir que a mídia pode ser renderizada
 */
export function isMediaMessage(message: LiveMsg): boolean {
  // Só considerar mídia se houver mediaUrl E messageType válido
  return !!(message.mediaUrl && message.messageType && message.messageType !== 'text' && message.messageType !== 'unknown');
}

/**
 * Obter tipo de mídia a partir da mensagem
 */
export function getMediaType(message: LiveMsg): 'image' | 'video' | 'audio' | 'document' | null {
  if (!message.messageType || message.messageType === 'text' || message.messageType === 'unknown') return null;
  
  return message.messageType;
}

/**
 * Verificar se um JID é de grupo
 */
export function isGroupJid(jid: string | undefined | null): boolean {
  if (!jid || typeof jid !== 'string') return false;
  return jid.includes('@g.us');
}

/**
 * Extrair nome de exibição a partir do JID
 */
export function getDisplayName(jid: string | undefined | null, name?: string): string {
  const toFormattedPhone = (value?: string): string | null => {
    if (!value) return null;
    let raw = value.trim();
    if (raw.includes('@')) raw = raw.split('@')[0];
    const digits = raw.replace(/\D/g, '');
    if (!digits) return null;
    // Se vier com DDI 55, remover para formatação nacional
    let national = digits;
    if (national.startsWith('55') && (national.length === 12 || national.length === 13)) {
      national = national.slice(2);
    }
    if (national.length === 10 || national.length === 11) {
      return formatPhone(national);
    }
    // Tentar formatar mesmo assim; formatPhone retorna o original se não casar
    return formatPhone(national);
  };

  // Nome já chega priorizado pelo hook: client_name → wa_push_name → wa_remote_jid
  if (name && String(name).trim() !== '') {
    const formatted = toFormattedPhone(name);
    return formatted || name;
  }

  if (!jid) return 'Sem nome';
  
  const formattedFromJid = toFormattedPhone(jid);
  return formattedFromJid || jid;
}

/**
 * Obter iniciais para avatar
 */
export function getAvatarInitials(name: string): string {
  const words = name.split(' ').filter(word => word.length > 0);
  if (words.length === 1) {
    return words[0].substring(0, 2).toUpperCase();
  }
  return words.slice(0, 2).map(word => word[0]).join('').toUpperCase();
}

/**
 * Ordenar mensagens cronologicamente (antigas primeiro, novas por último)
 */
export function sortMessagesChronologically(messages: LiveMsg[]): LiveMsg[] {
  return [...messages].sort((a, b) => {
    const timeA = new Date(a.waTs || a.timestamp || 0).getTime();
    const timeB = new Date(b.waTs || b.timestamp || 0).getTime();
    return timeA - timeB;
  });
}

/**
 * Filtrar mensagens por JID (garantir que pertencem à conversa correta)
 */
export function filterMessagesByJid(messages: LiveMsg[], jid: string): LiveMsg[] {
  return messages.filter(msg => msg.remoteJid === jid);
}

/**
 * Truncar texto longo para preview
 */
export function truncateText(text: string, maxLength: number = 50): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/**
 * Validar se URL de mídia é válida
 */
export function isValidMediaUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:');
}

/**
 * Obter última mensagem de uma conversa
 */
export function getLastMessage(messages: LiveMsg[]): LiveMsg | null {
  if (messages.length === 0) return null;
  
  const sorted = sortMessagesChronologically(messages);
  return sorted[sorted.length - 1];
}

/**
 * Contar mensagens não lidas (simulado - seria baseado em timestamp de visualização)
 */
export function getUnreadCount(messages: LiveMsg[], lastReadTimestamp?: number): number {
  if (!lastReadTimestamp) return messages.length;
  
  return messages.filter(msg => {
    const msgTime = new Date(msg.waTs || msg.timestamp || 0).getTime();
    return msgTime > lastReadTimestamp;
  }).length;
}
