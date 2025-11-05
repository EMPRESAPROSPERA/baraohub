// Minimal shared types to satisfy imports
export type ID = string;
export interface ApiResponse<T> { success: boolean; data?: T; error?: string; }
export interface BaseFilters { search?: string; dateFrom?: string; dateTo?: string; status?: string; }

// Reexport central de permissões do core
export type { UserPermissions } from '@/core/modules/users/types';

// Tipos utilitários usados nas integrações Evolution
export interface CampaignData { [key: string]: any }
export interface ProcessedLead { id: string; name?: string; phone?: string; [key: string]: any }
