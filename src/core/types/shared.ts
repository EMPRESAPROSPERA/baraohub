/**
 * Tipos compartilhados entre múltiplos módulos
 * Centraliza interfaces comuns para evitar duplicação
 */

// Tipos base para entidades
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface UserReference {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

// Status comuns do sistema
export type CommonStatus = 
  | 'pending' 
  | 'active' 
  | 'completed' 
  | 'cancelled' 
  | 'draft' 
  | 'approved'
  | 'rejected';

// Tipos para filtros
export interface BaseFilters {
  search?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

// Tipos para paginação
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

// Tipos para API responses
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Tipos para formulários
export interface FormState<T> {
  data: T;
  errors: Partial<Record<keyof T, string>>;
  isSubmitting: boolean;
  isDirty: boolean;
}

// Tipos para modais
export interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Tipos para componentes de lista
export interface ListComponentProps<T> {
  items: T[];
  isLoading?: boolean;
  error?: string;
  onSelect?: (item: T) => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
}

// Tipos para métricas
export interface MetricValue {
  current: number;
  previous: number;
  percentChange: number;
  trend: 'up' | 'down' | 'stable';
}

export interface DashboardMetric {
  label: string;
  value: MetricValue;
  format: 'currency' | 'number' | 'percentage';
  icon?: string;
}

// Tipos para upload de arquivos
export interface FileUploadState {
  file: File | null;
  progress: number;
  isUploading: boolean;
  error?: string;
}

export interface ImportResult {
  success: boolean;
  total: number;
  imported: number;
  failed: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}