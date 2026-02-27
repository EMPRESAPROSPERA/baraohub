/**
 * Permission Provider - Genérico e Reutilizável
 * 
 * Provider de permissões que pode ser adaptado para qualquer sistema.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BasePermissions,
  PermissionConfig,
  PermissionContext,
  PermissionProviderProps
} from './types';

// Criar contexto genérico
const PermissionContextInstance = createContext<PermissionContext | null>(null);

/**
 * Provider de Permissões Genérico
 * 
 * @example
 * ```tsx
 * // App.tsx
 * <PermissionProvider loadPermissions={loadUserPermissions}>
 *   <App />
 * </PermissionProvider>
 * ```
 */
export function PermissionProvider<T extends BasePermissions = BasePermissions>({
  children,
  loadPermissions,
  initialPermissions
}: PermissionProviderProps<T>) {
  const [permissions, setPermissions] = useState<T | null>(initialPermissions || null);
  const [isLoading, setIsLoading] = useState(!initialPermissions);

  // Carregar permissões
  useEffect(() => {
    if (initialPermissions) return;

    const load = async () => {
      try {
        setIsLoading(true);
        const perms = await loadPermissions();
        setPermissions(perms);
      } catch (error) {
        console.error('[Permissions] Erro ao carregar permissões:', error);
        setPermissions(null);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [loadPermissions, initialPermissions]);

  // Verificar permissão única
  const hasPermission = useCallback((check: PermissionConfig<T>): boolean => {
    if (!permissions) return false;
    if (typeof check === 'boolean') return check;
    if (typeof check === 'function') return check(permissions);
    return false;
  }, [permissions]);

  // Verificar múltiplas permissões (AND)
  const hasAllPermissions = useCallback((...checks: PermissionConfig<T>[]): boolean => {
    return checks.every(check => hasPermission(check));
  }, [hasPermission]);

  // Verificar múltiplas permissões (OR)
  const hasAnyPermission = useCallback((...checks: PermissionConfig<T>[]): boolean => {
    return checks.some(check => hasPermission(check));
  }, [hasPermission]);

  const value: PermissionContext<T> = {
    permissions,
    isLoading,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission
  };

  return (
    <PermissionContextInstance.Provider value={value as PermissionContext}>
      {children}
    </PermissionContextInstance.Provider>
  );
}

/**
 * Hook para usar permissões
 */
export function usePermissions<T extends BasePermissions = BasePermissions>(): PermissionContext<T> {
  const context = useContext(PermissionContextInstance);
  
  if (!context) {
    throw new Error('usePermissions deve ser usado dentro de PermissionProvider');
  }
  
  return context as PermissionContext<T>;
}



