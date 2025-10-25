// Evolution API Types - TODOS os tipos centralizados
// 🎯 Ponto único para importação de tipos

// Export all types from evolution.ts
export * from './evolution';

// Re-exports para compatibilidade com estruturas antigas
export type {
  EvolutionAPIConfig as Config,
  WhatsAppMessage as Message,
  EvolutionAPIResponse as Response,
  InstanceInfo,
  SendMessagePayload,
  SendMessageResponse,
  EvolutionMessage,
  FetchMessagesParams,
  FetchMessagesResponse,
  WhatsAppIntegration,
  UseEvolutionAPIReturn,
  UseWhatsAppIntegrationReturn,
  UseEvolutionMessagesReturn
} from './evolution';
