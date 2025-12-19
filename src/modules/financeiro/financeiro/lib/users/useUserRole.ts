/**
 * Hook para gerenciar role do usuário
 */

import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';

/**
 * Hook para obter o role do usuário atual
 * @returns Role do usuário (superadmin, admin, vendedor, etc.)
 */
export function useUserRole() {
  const { data: permissions, isLoading } = useUserPermissions();
  
  console.log('[useUserRole] 👮 Role:', permissions?.role, 'isSuperAdmin:', permissions?.isSuperAdmin);
  
  return {
    role: permissions?.role || 'vendedor',
    isSuperAdmin: permissions?.isSuperAdmin || false,
    isAdmin: permissions?.isAdmin || false,
    isLoading,
  };
}

/**
 * Hook para verificar se usuário tem um role específico
 * @param requiredRole - Role requerido
 * @returns true se usuário tem o role
 */
export function useHasRole(requiredRole: string) {
  const { role, isSuperAdmin, isAdmin, isLoading } = useUserRole();
  
  let hasRole = role === requiredRole;
  
  // Se for superadmin, ele tem acesso a tudo
  if (requiredRole === 'superadmin') hasRole = isSuperAdmin;
  if (requiredRole === 'admin') hasRole = isAdmin;
  
  console.log(`[useHasRole] 🔍 Checking: ${requiredRole}`, { role, isSuperAdmin, isAdmin, hasRole });
  
  return {
    hasRole,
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
