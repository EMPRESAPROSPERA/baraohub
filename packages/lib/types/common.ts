// Common Types across the application
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyScoped {
  company_id: string;
}

export interface UserScoped {
  user_id: string;
}

export type UserRole = 
  | 'superadmin'
  | 'admin_grupo'
  | 'gerente_geral'
  | 'gerente_rh'
  | 'gerente_comercial'
  | 'gerente_financeiro'
  | 'gerente_marketing'
  | 'gerente_producao'
  | 'gerente_logistica'
  | 'colaborador';

export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface ApiResponse<T> {
  data: T;
  error: string | null;
  status: 'success' | 'error';
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}