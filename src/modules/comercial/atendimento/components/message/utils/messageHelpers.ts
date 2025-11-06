import { MessageType, MessageAttachment } from './types';

/**
 * Utilitários para manipulação de mensagens
 * Funções auxiliares para formatação e validação
 */

/**
 * Formata timestamp para exibição
 */
export const formatMessageTime = (timestamp: string | Date): string => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Formata data para exibição
 */
export const formatMessageDate = (timestamp: string | Date): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Verifica se mensagem tem anexos
 */
export const hasAttachments = (message: MessageType): boolean => {
  return !!(message.attachments && 
    (Array.isArray(message.attachments) ? message.attachments.length > 0 : true));
};

/**
 * Obtém primeiro anexo da mensagem
 */
export const getFirstAttachment = (message: MessageType): MessageAttachment | null => {
  if (!message.attachments) return null;
  
  if (Array.isArray(message.attachments)) {
    return message.attachments[0] || null;
  }
  
  return message.attachments;
};

/**
 * Obtém todos os anexos da mensagem
 */
export const getAllAttachments = (message: MessageType): MessageAttachment[] => {
  if (!message.attachments) return [];
  
  if (Array.isArray(message.attachments)) {
    return message.attachments;
  }
  
  return [message.attachments];
};

/**
 * Verifica se mensagem é de sistema
 */
export const isSystemMessage = (message: MessageType): boolean => {
  return message.sender_type === 'system';
};

/**
 * Verifica se mensagem é do cliente
 */
export const isClientMessage = (message: MessageType): boolean => {
  return message.sender_type === 'client';
};

/**
 * Verifica se mensagem é do agente
 */
export const isAgentMessage = (message: MessageType): boolean => {
  return message.sender_type === 'agent';
};

/**
 * Obtém nome do remetente
 */
export const getSenderName = (message: MessageType): string => {
  if (message.sender_name) return message.sender_name;
  
  switch (message.sender_type) {
    case 'client':
      return 'Cliente';
    case 'agent':
      return 'Agente';
    case 'system':
      return 'Sistema';
    default:
      return 'Desconhecido';
  }
};

/**
 * Valida se mensagem está completa
 */
export const isValidMessage = (message: Partial<MessageType>): boolean => {
  return !!(message.id && message.msg_content && message.sender_type && message.timestamp);
};

/**
 * Cria mensagem vazia com valores padrão
 */
export const createEmptyMessage = (overrides: Partial<MessageType> = {}): MessageType => {
  return {
    id: '',
    message: '',
    sender_type: 'client',
    timestamp: new Date().toISOString(),
    is_read: false,
    from_agent: false,
    ...overrides
  };
};
