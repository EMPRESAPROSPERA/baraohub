/**
 * 🚀 Evolution API Types - UNIFICADO
 * Tipos TypeScript centralizados para toda a Evolution API
 * Integração completa de todas as estruturas
 */

// ===== INSTANCE TYPES =====

export interface InstanceInfo {
  instance: string;
  status: 'online' | 'offline' | 'connecting' | 'disconnected';
  phone?: {
    number: string;
    battery?: number;
    plugged?: boolean;
  };
  webhook?: {
    url?: string;
    enabled?: boolean;
  };
  qrcode?: {
    code?: string;
    base64?: string;
  };
  connection?: {
    isConnected: boolean;
    lastSeen?: number;
  };
}

export interface InstanceStatus {
  instance: string;
  status: 'online' | 'offline' | 'connecting';
  isConnected: boolean;
  lastSeen?: number;
}

// ===== MESSAGE TYPES =====

export interface SendMessagePayload {
  instance: string;
  to?: string;        // Para compatibilidade com estrutura antiga
  number?: string;    // Para compatibilidade com estrutura nova
  message?: string;   // Para compatibilidade com estrutura antiga
  text?: string;      // Para compatibilidade com estrutura nova
  media?: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    caption?: string;
  };
  delay?: number;     // Para compatibilidade
}

export interface SendMessageResponse {
  success: boolean;
  id?: string;
  error?: string;
  timestamp?: number;
  data?: unknown;        // Para compatibilidade
}

export interface EvolutionMessage {
  key: {
    remoteJid: string;
    fromMe: boolean;
    id: string;
  };
  messageTimestamp: number;
  message: {
    conversation?: string;
    imageMessage?: ImageMessage;
    videoMessage?: VideoMessage;
    audioMessage?: AudioMessage;
    documentMessage?: DocumentMessage;
  };
  messageType: string;
}

export interface ImageMessage {
  url?: string;
  mimetype?: string;
  caption?: string;
  fileLength?: number;
  height?: number;
  width?: number;
}

export interface VideoMessage {
  url?: string;
  mimetype?: string;
  caption?: string;
  fileLength?: number;
  seconds?: number;
  height?: number;
  width?: number;
}

export interface AudioMessage {
  url?: string;
  mimetype?: string;
  fileLength?: number;
  seconds?: number;
}

export interface DocumentMessage {
  url?: string;
  mimetype?: string;
  fileName?: string;
  fileLength?: number;
  caption?: string;
}

// ===== FETCH MESSAGES TYPES =====

export interface FetchMessagesParams {
  instance?: string;  // Para compatibilidade
  where: {
    key: {
      remoteJid: string;
    };
  };
  limit?: number;
}

export interface FetchMessagesResponse {
  messages: EvolutionMessage[];
  total?: number;
  page?: number;
  success?: boolean;  // Para compatibilidade
  data?: unknown;        // Para compatibilidade
  error?: string;    // Para compatibilidade
}

// ===== WEBHOOK TYPES =====

export interface WebhookConfig {
  url: string;
  enabled: boolean;
  events?: string[];
}

export interface WebhookResponse {
  success: boolean;
  webhook?: WebhookConfig;
  error?: string;
}

// ===== HEALTH TYPES =====

export interface HealthStatus {
  ok: boolean;
  uptime: number;
  timestamp: number;
  version?: string;
}

// ===== API CLIENT TYPES =====

export interface EvolutionAPIConfig {
  baseURL?: string;   // Nova estrutura
  apiUrl?: string;    // Estrutura antiga - compatibilidade
  apiKey: string;
  instanceName?: string;  // Para compatibilidade
  timeout?: number;
}

export interface EvolutionAPIError {
  status: number;
  message: string;
  code?: string;
}

// ===== API STATUS TYPES =====

export interface EvolutionAPIStatus {
  isConnected: boolean;
  isConfigured: boolean;
  isOperating: boolean;
  lastCheck: Date | null;
}

export interface EvolutionAPILog {
  id: string;
  timestamp: Date;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  data?: unknown;
}

// ===== INTEGRATION TYPES =====

export interface WhatsAppIntegration {
  id?: string;
  name?: string;               // Estrutura antiga
  instance_name: string;       // Estrutura nova
  api_url: string;
  api_key: string;
  is_active: boolean;
  is_connected?: boolean;
  webhook_url?: string;
  auto_reply?: boolean;
  auto_reply_message?: string;
  business_hours_enabled?: boolean;
  business_hours_start?: string;
  business_hours_end?: string;
  created_at?: string;
  updated_at?: string;
}

export interface WhatsAppMetrics {
  total_messages: number;
  sent_messages: number;
  received_messages: number;
  last_activity: string;
}

export interface WhatsAppMessage {
  number: string;
  text: string;
  delay?: number;
}

// ===== HOOK RETURN TYPES =====

export interface UseEvolutionAPIReturn {
  // Core API
  status: EvolutionAPIStatus | 'idle' | 'loading' | 'connected' | 'error';  // União para compatibilidade
  sendMessage: (payload: SendMessagePayload) => Promise<SendMessageResponse>;
  fetchMessages?: (params: FetchMessagesParams) => Promise<FetchMessagesResponse>;
  getInstanceInfo?: (instance: string) => Promise<InstanceInfo>;
  isConnected: boolean;
  isLoading: boolean;
  error: Error | null;
  
  // Estrutura antiga - compatibilidade
  api?: unknown;
  logs?: EvolutionAPILog[];
  isOperating?: boolean;
  lastResponse?: EvolutionAPIResponse;
  
  // Configuration
  setConfig?: (config: EvolutionAPIConfig) => void;
  config?: EvolutionAPIConfig | null;
  
  // Operations
  testConnection?: () => Promise<EvolutionAPIResponse>;
  createInstance?: () => Promise<EvolutionAPIResponse>;
  getInstance?: () => Promise<EvolutionAPIResponse>;
  getQRCode?: () => Promise<EvolutionAPIResponse>;
  
  // Utilities
  addLog?: (type: EvolutionAPILog['type'], message: string, data?: unknown) => void;
  clearLogs?: () => void;
}

export interface UseWhatsAppIntegrationReturn {
  integrations: WhatsAppIntegration[];
  createIntegration: (config: unknown) => Promise<void>;
  updateIntegration: (id: string, config: unknown) => Promise<void>;
  deleteIntegration: (id: string) => Promise<void>;
  isLoading: boolean;
  error: Error | null;
}

export interface UseEvolutionMessagesReturn {
  fetchMessages: (params: {
    conversationId: string;
    phoneNumber: string;
    instanceName: string;
    limit?: number;
  }) => Promise<void>;
  isFetching: boolean;
  error: Error | null;
}

// ===== RESPONSE TYPES (Compatibilidade) =====

export interface EvolutionAPIResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}

// ===== TYPE ALIASES (Compatibilidade) =====

export type Config = EvolutionAPIConfig;
export type Message = WhatsAppMessage;
export type Response = EvolutionAPIResponse;