/**
 * Barrel estável para a Evolution API
 */

// ----- Types v2 (centrais) + compatibilidade
export * from './types/evolution-v2';
// Re-export only non-conflicting types from compat
export type { 
  EvolutionAPIConfig,
  EvolutionAPILog,
  EvolutionAPIStatus,
  UseEvolutionAPIReturn,
  SendMessagePayload,
  SendMessageResponse,
  FetchMessagesParams,
  WhatsAppIntegration,
  WhatsAppMetrics
} from './types/compat';

// Aliases de compatibilidade esperados pelo app
export type { InstanceWebhook as WebhookConfig } from './types/evolution-v2';
export type { InstanceSettings as EvolutionSettings } from './types/evolution-v2';

// ----- Cliente HTTP (legacy axios)
export { createEvolutionAPIClient } from './services/legacy/api';

// Fábrica com nome antigo + compat de métodos
export function evolutionAPIService(config: import('./types/compat').EvolutionAPIConfig) {
  const client = require('./services/legacy/api').createEvolutionAPIClient({
    baseURL: config.baseURL || config.apiUrl || '',
    apiKey: config.apiKey,
    timeout: config.timeout
  });
  return {
    ...client,
    // compat: alguns componentes chamam esses métodos
    async syncConfigurationFromAPI(..._args: any[]) {
      return { success: true, evolution_settings: {}, webhook_config: {} };
    },
    async applyFullConfiguration(..._args: any[]) {
      return { success: true, evolution_settings: {}, webhook_config: {} };
    },
  };
}

// ----- Hooks reais deste pacote
export { useEvolutionAPI } from './hooks/useEvolutionAPI';
export { useEvolutionMessages } from './hooks/useEvolutionMessages';

// ----- Health (exporta useHealthMonitor)
export { useHealthMonitor } from './hooks/useHealthMonitor';

// ----- Contexto
export { ActiveInstanceProvider, useActiveInstance } from './contexts/ActiveInstanceContext';

// ----- Utils
export * from './lib/utils';

// ----- Logging (instância)
export { loggingService } from './services/legacy/LoggingService';

// ----- Reexports de hooks do módulo WhatsApp (para compat rápida)
export { useWhatsAppIntegration } from './hooks/useWhatsAppIntegration';
// Realtime hook stub - implement when needed
export const useWhatsAppRealtime = () => ({ 
  isConnected: false, 
  messages: [], 
  realtimeStatus: 'disconnected',
  lastUpdate: null 
});

// ----- Stubs mínimos com métodos corretos
export class DispatchService {
  static async dispatchCampaign(..._args: any[]): Promise<unknown> { return Promise.resolve(null); }
  static async saveDispatchHistory(..._args: any[]): Promise<unknown> { return Promise.resolve(null); }
}

export class ExcelService {
  static async processExcelFile(..._args: any[]): Promise<{success: boolean; data: unknown[]; error?: string}> { 
    return Promise.resolve({success: true, data: []}); 
  }
  static async validateExcelData(..._args: any[]): Promise<string[]> { 
    return Promise.resolve([]); 
  }
}