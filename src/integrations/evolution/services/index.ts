// Services - Exports centralizados
// 🎯 Ponto único de importação para todos os services

// Base Services
export { BaseApiService } from './BaseApiService';

// Business Services
export { CampaignService } from './campaignService';
export { DispatchService } from './dispatchService';
export { EvolutionPermissionService } from './permissionService';
export { ExcelService } from './excelService';
export { NegocioService, negocioService } from './NegocioService';

// Evolution API Service
export { evolutionAPIService } from './evolutionAPI';
export type { EvolutionSettings, WebhookConfig, EvolutionInstanceConfig } from './evolutionAPI';

// Legacy Services
export { SupabaseService } from './legacy/supabase';
export { loggingService } from './legacy/LoggingService';
export { healthManager } from './legacy/HealthManager';
export { 
  EvolutionAPIClient, 
  createEvolutionAPIClient,
  type EvolutionAPIConfig 
} from './legacy/api';
