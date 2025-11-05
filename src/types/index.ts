// Minimal shared types to satisfy imports
export type ID = string;
export interface ApiResponse<T> { success: boolean; data?: T; error?: string; }
export interface BaseFilters { search?: string; dateFrom?: string; dateTo?: string; status?: string; }
