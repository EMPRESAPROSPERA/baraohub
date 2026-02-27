/**
 * Sistema de Permissões Genérico
 * 
 * Tipos e interfaces para sistema de permissões completamente genérico
 * que pode ser adaptado para qualquer projeto.
 */

/**
 * Configuração de permissões base
 */
export interface BasePermissions {
  /** Se o usuário é administrador */
  is_admin?: boolean;
  /** Role/papel do usuário */
  role?: string;
  /** Permissões por módulo */
  modules?: Record<string, boolean>;
  /** Permissões customizadas */
  custom?: Record<string, unknown>;
}

/**
 * Verificador de permissão (função)
 */
export type PermissionChecker<T = BasePermissions> = (permissions: T) => boolean;

/**
 * Configuração de permissão (booleano ou função)
 */
export type PermissionConfig<T = BasePermissions> = boolean | PermissionChecker<T>;

/**
 * Contexto de permissões
 */
export interface PermissionContext<T = BasePermissions> {
  /** Permissões do usuário atual */
  permissions: T | null;
  /** Se está carregando */
  isLoading: boolean;
  /** Verificar se tem permissão */
  hasPermission: (check: PermissionConfig<T>) => boolean;
  /** Verificar múltiplas permissões (AND) */
  hasAllPermissions: (...checks: PermissionConfig<T>[]) => boolean;
  /** Verificar múltiplas permissões (OR) */
  hasAnyPermission: (...checks: PermissionConfig<T>[]) => boolean;
}

/**
 * Props do Provider de Permissões
 */
export interface PermissionProviderProps<T = BasePermissions> {
  /** Filhos */
  children: React.ReactNode;
  /** Função para carregar permissões */
  loadPermissions: () => Promise<T>;
  /** Permissões iniciais (opcional) */
  initialPermissions?: T;
}



