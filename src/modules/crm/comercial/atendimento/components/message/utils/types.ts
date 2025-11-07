/**
 * Tipos para componentes de mensagem
 * Seguindo boas práticas de TypeScript - evitar 'any'
 */

// Props do componente principal Message
export interface MessageProps {
  messages?: MessageType[];
  message: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onAttachmentAdd: (files: File[]) => void;
  attachments?: File[];
  onAttachmentRemove: (index: number) => void;
  isLoading?: boolean;
  className?: string;
}

export interface MessageAttachment {
  id?: string;
  url?: string;
  filename?: string;
  name?: string; // Campo alternativo para filename
  mimetype?: string;
  type?: string; // Campo alternativo para mimetype
  size?: number;
  fileLength?: string | number;
  
  // Campos específicos do WhatsApp
  mediaKey?: string;
  fileEncSha256?: string;
  directPath?: string;
  jpegThumbnail?: string;
  crypto_metadata?: {
    jpegThumbnail?: string;
    [key: string]: unknown;
  };
  
  // Campos de descriptografia
  decrypted_url?: string;
}

export interface MessageType {
  id: string;
  conversation_id?: string;
  message: string;
  sender_type: 'client' | 'agent' | 'system';
  sender_name?: string;
  timestamp: string;
  wa_timestamp?: number | null;
  message_type?: string;
  attachments?: MessageAttachment | MessageAttachment[];
  is_read?: boolean;
  from_agent?: boolean; // Campo de compatibilidade
}

export interface MessageItemProps {
  message: MessageType;
}

export interface MessageInputProps {
  message: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onAttachmentAdd: (files: File[]) => void;
  attachments: File[];
  onAttachmentRemove: (index: number) => void;
  isLoading?: boolean;
}

export interface MediaRendererProps {
  message: {
    id?: string;
    message?: string;
    message_type?: string;
    attachments?: MessageAttachment | MessageAttachment[];
    sender_type?: 'client' | 'agent' | 'system';
    timestamp?: string;
    conversation_id?: string;
  };
}

export interface AttachmentRendererProps {
  attachment: MessageAttachment;
  isWhatsAppLink?: boolean;
}

export interface EncryptedMediaRendererProps {
  message: MessageType;
  attachment: MessageAttachment;
  messageType: 'image' | 'video' | 'audio' | 'document';
}
