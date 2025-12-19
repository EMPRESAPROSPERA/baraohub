// Tipos para o módulo WhatsApp Live
// Integrado com Evolution API v2

import type { 
  EvolutionResponse,
  InstanceStatus,
  MessageType,
  PresenceType,
  ReactionType
} from '@/integrations/evolution/types/evolution-v2';
import type { LiveMsg } from "@/modules/plataforma/atendimento/_base/whatsapp-live/types/LiveMsg";

// ===== TIPOS BASE =====

export interface LiveConversation {
  instance: string;
  jid: string;
  remoteJid?: string;
  unreadCount?: number;
  lastMessage?: string;
  lastMessageTimestamp?: number;
  isGroup?: boolean;
  name?: string;
  participantCount?: number;
}

export interface MediaModalState {
  isOpen: boolean;
  mediaUrl: string;
  mediaType: 'image' | 'video' | 'audio' | 'document' | 'sticker';
  fileName?: string;
  fileSize?: number;
  caption?: string;
}

export interface ConversationSelection {
  instance: string;
  conversationId?: string; // ✅ ID ÚNICO da base de dados (chat_conversations.id)
  lid?: string; // ✅ Identificador lógico WhatsApp
  jid?: string; // ✅ Identificador WhatsApp original  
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
  // Novos campos para Evolution API v2
  messageType?: MessageType;
  delay?: number;
  presence?: PresenceType;
}

export interface LiveConversationState {
  messages: LiveMsg[];
  loading: boolean;
  selected: ConversationSelection | null;
  hasMoreMessages: boolean;
  error?: string;
  loadingOlder?: boolean;
}

export interface MediaDecryptionResult {
  decryptedUrl: string;
  success: boolean;
  error?: string;
  fileSize?: number;
  mimeType?: string;
  metadata?: {
    source?: string;
    [key: string]: unknown;
  };
  fallbackUsed?: boolean;
}

export interface StorageStats {
  messageCount: number;
  estimatedSizeMB: number;
  mediaCount: number;
  lastCleanup?: Date;
}

export interface ConversationListItem {
  id: string; // ✅ ID ÚNICO da base de dados (chat_conversations.id)
  remoteJid: string;
  lid?: string;
  unreadCount: number;
  lastMessage?: string;
  lastMessageTime?: Date;
  isGroup: boolean;
  name?: string;
  pushName?: string;
  participantCount?: number;
  // Novos campos para Evolution API v2
  lastMessageType?: MessageType;
  isArchived?: boolean;
  isMuted?: boolean;
  isPinned?: boolean;
  profilePicUrl?: string;
  // Campos de negócio para o sidebar
  assignedTo?: string;
  assignedToName?: string;
  tags?: string[];
  // Campo da instância para filtro
  instanceName?: string;
  instanceId?: string;
}

// ===== TIPOS DE MENSAGEM EVOLUTION API v2 =====
// LiveMsg unificado importado de '@/lib/types'

// ===== TIPOS DE INSTÂNCIA =====

export interface WhatsAppInstance {
  instance_name: string;
  is_active: boolean;
  status?: InstanceStatus;
  phone_number?: string;
  display_name?: string;
  // Novos campos para Evolution API v2
  qrcode?: string;
  integration?: string;
  webhook?: {
    url: string;
    events: string[];
    enabled: boolean;
  };
  settings?: {
    rejectCall: boolean;
    groupsIgnore: boolean;
    alwaysOnline: boolean;
    readMessages: boolean;
    readStatus: boolean;
    syncFullHistory: boolean;
  };
}

// ===== TIPOS DE CONFIGURAÇÃO =====

export interface EvolutionConfig {
  baseURL: string;
  apiKey: string;
  instanceName: string;
  timeout?: number;
  webhook?: {
    url: string;
    events: string[];
    enabled: boolean;
  };
  settings?: {
    rejectCall: boolean;
    groupsIgnore: boolean;
    alwaysOnline: boolean;
    readMessages: boolean;
    readStatus: boolean;
    syncFullHistory: boolean;
  };
}

// ===== TIPOS DE RESPOSTA =====

export interface LiveAPIResponse<T = unknown> extends EvolutionResponse<T> {
  timestamp: number;
  requestId?: string;
}

// ===== TIPOS DE EVENTOS =====

export interface LiveEvent {
  type: 'message' | 'status' | 'presence' | 'reaction' | 'typing' | 'online';
  data: unknown;
  timestamp: number;
  instance: string;
}

// ===== TIPOS DE FILTROS =====

export interface MessageFilter {
  jid?: string;
  messageType?: MessageType;
  direction?: 'in' | 'out';
  hasMedia?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchText?: string;
  tags?: string[];
}

// ===== TIPOS DE ESTATÍSTICAS =====

export interface LiveStats {
  totalMessages: number;
  totalConversations: number;
  mediaCount: number;
  unreadCount: number;
  lastActivity: Date;
  instanceStatus: InstanceStatus;
  connectionHealth: 'excellent' | 'good' | 'fair' | 'poor';
}
