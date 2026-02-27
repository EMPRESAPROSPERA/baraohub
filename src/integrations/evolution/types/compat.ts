// src/services/api/evolution/types/compat.ts

// --- Estados simples usados em vários componentes/paineis ---
export type EvolutionAPIStatus = 'idle' | 'loading' | 'connected' | 'error';

// Aceita baseURL (legacy) e apiUrl (componentes antigos)
export interface EvolutionAPIConfig {
  baseURL?: string;           // usado pelo cliente Axios
  apiKey: string;
  timeout?: number;
  // compatibilidade:
  apiUrl?: string;           // alguns componentes leem config.apiUrl
  instanceName?: string;     // alguns componentes exibem/armazenam isso
}

// Log genérico
export interface EvolutionAPILog {
  id?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  data?: unknown;
  timestamp?: number;        // epoch ms
}

// Tipos mínimos usados em telas
export interface InstanceInfo {
  instanceName: string;
  instanceId?: string;
  status?: string;
}

export type HealthStatus = 'ok' | 'degraded' | 'down' | string;

// Tipos para payload/response de mensagem
export interface SendMessagePayload {
  instance: string;
  number: string;
  text?: string;
  delay?: number;
  media?: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    caption?: string;
    fileName?: string;
  };
}

export interface SendMessageResponse {
  success: boolean;
  id?: string | null;
  data?: unknown;
  error?: string;
  timestamp?: number;
}

export interface FetchMessagesParams {
  instance: string;
  where: { key: { remoteJid: string } };
  limit?: number;
}

// Contrato "amplo" para o hook (campos extras são opcionais)
export interface UseEvolutionAPIReturn {
  status: EvolutionAPIStatus;
  isConnected: boolean;
  isLoading: boolean;
  error: Error | null;

  // principais
  sendMessage: (p: SendMessagePayload) => Promise<SendMessageResponse>;
  fetchMessages: (p: FetchMessagesParams) => Promise<unknown>;
  getInstanceInfo: (instance: string) => Promise<unknown>;

  // compatibilidade com paineis/antigos (opcionais)
  config?: EvolutionAPIConfig | null;
  setConfig?: (c: EvolutionAPIConfig) => void;

  logs?: EvolutionAPILog[];
  addLog?: (type: string, message: string, data?: unknown) => void;
  clearLogs?: () => void;
  lastResponse?: unknown;

  testConnection?: () => Promise<unknown>;
  getQRCode?: (instance: string) => Promise<unknown>;
  createInstance?: (instance: string) => Promise<unknown>;
  getInstance?: (instance: string) => Promise<unknown>;
}

// --------- Integração/Estatísticas (usadas por telas) ----------
export type WhatsAppIntegration = {
  id: string;
  api_url: string;
  api_key: string;
  instance_name?: string | null;
  is_active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

export interface WhatsAppMetrics {
  sent: number;
  delivered: number;
  failed: number;
  lastSync?: number;
}