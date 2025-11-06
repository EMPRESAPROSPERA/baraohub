// Tipos compartilhados globais
export type ID = string;
export interface ApiResponse<T> { 
  success: boolean; 
  data?: T; 
  error?: string; 
}
export interface BaseFilters { 
  search?: string; 
  dateFrom?: string; 
  dateTo?: string; 
  status?: string; 
}

// Reexport central de permissões do core
export type { UserPermissions } from '@/core/modules/users/types';

// Nota: CampaignData e ProcessedLead foram movidos para src/modules/comercial/disparo/types/index.ts
// pois são específicos do módulo de disparo
