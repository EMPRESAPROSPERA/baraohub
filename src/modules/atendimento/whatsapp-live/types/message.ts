/**
 * Tipos específicos para mensagens do WhatsApp
 * Criado para melhorar type safety e reduzir uso de `any`
 */

/**
 * Interface para timestamps de mensagens
 * Suporta diferentes formatos de timestamp (string ISO ou number unix)
 */
export interface MessageTimestamp {
  /** Timestamp do WhatsApp (preferencial) */
  waTs?: string | number;
  /** Timestamp do sistema (fallback) */
  timestamp?: string | number;
  /** Data de criação no banco */
  created_at?: string;
}

/**
 * Interface para informações de mídia em mensagens
 */
export interface MessageMedia {
  /** URL da mídia (criptografada) */
  mediaUrl?: string | null;
  /** Tipo de mídia (image, video, audio, document) */
  mediaType?: string | null;
  /** Nome do arquivo */
  mediaFileName?: string | null;
  /** Tamanho do arquivo em bytes */
  mediaSize?: number | null;
  /** Chave de criptografia */
  mediaKey?: string | null;
  /** URL descriptografada (após processamento) */
  decryptedUrl?: string | null;
  /** Se a mídia já foi descriptografada */
  isDecrypted?: boolean;
  /** MIME type */
  mimetype?: string | null;
  /** Largura (para imagens/vídeos) */
  width?: number | null;
  /** Altura (para imagens/vídeos) */
  height?: number | null;
  /** Duração (para áudios/vídeos) em segundos */
  duration?: number | null;
}

/**
 * Interface para metadados de mensagem
 */
export interface MessageMetadata {
  /** ID único da mensagem */
  msgId?: string;
  /** ID da mensagem no WhatsApp */
  whatsappMessageId?: string | null;
  /** Tipo de mensagem (text, image, video, audio, etc) */
  messageType?: string;
  /** Direção da mensagem (in/out) */
  direction?: 'in' | 'out';
  /** Se a mensagem é do usuário atual */
  isFromMe?: boolean;
  /** Status de leitura */
  isRead?: boolean;
  /** Status de entrega */
  isDelivered?: boolean;
  /** Status geral da mensagem */
  messageStatus?: string | null;
}

/**
 * Interface para identificadores de conversa
 */
export interface ConversationIdentifiers {
  /** JID do WhatsApp (formato: numero@s.whatsapp.net) */
  remoteJid?: string;
  /** LID (Local ID) da conversa */
  remoteLid?: string;
  /** ID da conversa no banco de dados */
  conversationId?: string;
  /** Instância do WhatsApp */
  instance?: string;
}

/**
 * Type guard para verificar se mensagem tem timestamp válido
 */
export function hasValidTimestamp(msg: unknown): msg is MessageTimestamp {
  if (typeof msg !== 'object' || msg === null) return false;
  const m = msg as MessageTimestamp;
  return !!(m.waTs || m.timestamp || m.created_at);
}

/**
 * Type guard para verificar se mensagem tem mídia
 */
export function hasMedia(msg: unknown): msg is MessageMedia {
  if (typeof msg !== 'object' || msg === null) return false;
  const m = msg as MessageMedia;
  return !!(m.mediaUrl || m.decryptedUrl);
}

/**
 * Extrai timestamp em millisegundos de uma mensagem
 * @param msg Mensagem com timestamp
 * @returns Timestamp em ms ou 0 se inválido
 */
export function getMessageTimestampMs(msg: MessageTimestamp): number {
  const ts = msg.waTs || msg.timestamp || msg.created_at || 0;
  
  if (typeof ts === 'number') {
    // Já é timestamp em ms
    return ts;
  }
  
  if (typeof ts === 'string') {
    // Converter ISO string para ms
    const parsed = new Date(ts).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }
  
  return 0;
}

/**
 * Verifica se duas mensagens são duplicadas
 * @param msg1 Primeira mensagem
 * @param msg2 Segunda mensagem
 * @param thresholdMs Diferença máxima de tempo em ms para considerar duplicada
 * @returns true se as mensagens são consideradas duplicadas
 */
export function areMessagesDuplicate(
  msg1: MessageMetadata & MessageTimestamp,
  msg2: MessageMetadata & MessageTimestamp,
  thresholdMs: number = 2000
): boolean {
  // Critério 1: msgId idêntico
  if (msg1.msgId && msg2.msgId && msg1.msgId === msg2.msgId) {
    return true;
  }
  
  // Critério 2: timestamps muito próximos + mesmo tipo
  const ts1 = getMessageTimestampMs(msg1);
  const ts2 = getMessageTimestampMs(msg2);
  
  if (ts1 && ts2) {
    const timeDiff = Math.abs(ts1 - ts2);
    if (timeDiff < thresholdMs && 
        msg1.messageType === msg2.messageType && 
        msg1.direction === msg2.direction) {
      return true;
    }
  }
  
  return false;
}

