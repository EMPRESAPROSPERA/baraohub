/**
 * Utilitários de formatação para ConversationChat
 */

/**
 * Formata timestamp de mensagem
 */
export const formatTimestamp = (timestamp: string, whatsappTimestamp?: number | null): string => {
  const effectiveTimestamp = whatsappTimestamp ? new Date(whatsappTimestamp) : new Date(timestamp);
  
  return effectiveTimestamp.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Determina fonte do timestamp
 */
export const getTimestampSource = (whatsappTimestamp?: number | null): string => {
  return whatsappTimestamp ? 'WhatsApp' : 'Sistema';
};

/**
 * Extrai ID do lead do nome da conversa
 */
export const getLeadId = (clientName?: string, conversationId?: string): string => {
  const nameMatch = clientName?.match(/Lead #(\d+)/);
  if (nameMatch) return nameMatch[1];
  return conversationId?.toString().slice(-6) || 'N/A';
};

/**
 * Determina tipo de ícone baseado no tipo de envio
 */
export const getMessageIconType = (sentVia: string, fromAgent: boolean): 'whatsapp' | 'agent' | 'client' => {
  if (sentVia?.includes('whatsapp') || sentVia?.includes('auto')) {
    return 'whatsapp';
  }
  if (fromAgent) {
    return 'agent';
  }
  return 'client';
};

