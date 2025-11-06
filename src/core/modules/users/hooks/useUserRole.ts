/**
 * Hook para gerenciar role do usuário
 */

import { useUserPermissions } from './useUserPermissions';
import { UserRole } from '../types';

export type { UserRole };

/**
 * Hook para obter o role do usuário atual
 * @returns Role do usuário (superadmin, admin, vendedor, etc.)
 */
export function useUserRole() {
  const { data: permissions, isLoading } = useUserPermissions();
  const role = (permissions?.role || 'vendedor') as UserRole;
  
  return {
    role,
    isLoading,
    isAdmin: role === 'admin' || role === 'superadmin',
    isSupervisor: role === 'supervisor',
  };
}

/**
 * Hook para verificar se usuário tem um role específico
 * @param requiredRole - Role requerido
 * @returns true se usuário tem o role
 */
export function useHasRole(requiredRole: string) {
  const { role, isLoading } = useUserRole();
  
  return {
    hasRole: role === requiredRole,
    isLoading,
  };
}

/**
 * Hook para verificar se usuário tem um dos roles especificados
 * @param roles - Array de roles aceitos
 * @returns true se usuário tem um dos roles
 */
export function useHasAnyRole(roles: string[]) {
  const { role, isLoading } = useUserRole();
  
  return {
    hasRole: roles.includes(role),
    isLoading,
  };
}
