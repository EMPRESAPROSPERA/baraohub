
export interface LiveConversation {
  id: string;
  remoteJid: string;
  lid?: string; // identificador único do dispositivo
  unreadCount?: number;
  lastMessage?: string;
  lastMessageTime?: Date;
  isGroup?: boolean;
  name?: string;
  pushName?: string;
  participantCount?: number;
  profilePicUrl?: string;
  status?: string; // status interno do atendimento
  assignedTo?: string; // ID do usuário responsável
  tags?: string[];
  
  // Campos de compatibilidade com ChatConversation
  conv_type?: 'individual' | 'group';
  conv_tags?: string[];
  conv_status?: string;
  conv_assigned_to?: string;
}

export interface ConversationSelection {
  conversationId: string;
  action?: 'view' | 'assign' | 'transfer';
  jid: string;
  lid?: string;
  instance: string;
  name?: string;
  pushName?: string;
  isGroup?: boolean;
  participantCount?: number;
  profilePicUrl?: string;
}

export interface MessageSendData {
  text?: string;
  file?: File;
  caption?: string;
  ptt?: boolean;
}

export interface MediaModalState {
  isOpen: boolean;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'document';
  fileName?: string;
}

export interface ConversationListItem {
  id: string;
  remoteJid: string;
  lid?: string;
  unreadCount: number;
  lastMessage?: string;
  lastMessageTime?: Date;
  isGroup?: boolean;
  name?: string;
  participantCount?: number;
  profilePicUrl?: string;
}
