/**
 * Hook para carregar itens de menu dos módulos
 */

import { useMemo } from 'react';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { getMenuItems } from '../moduleLoader';
import { MenuItemConfig } from '../types';

export interface UseModuleMenuResult {
  menuItems: MenuItemConfig[];
  isLoading: boolean;
}

/**
 * Hook que retorna itens de menu baseado nos módulos registrados
 * e nas permissões do usuário atual
 */
export function useModuleMenu(): UseModuleMenuResult {
  const { data: permissions, isLoading } = useUserPermissions();

  console.log('[useModuleMenu] 🎯 Hook chamado:', {
    hasPermissions: !!permissions,
    isLoading,
    permissions: permissions ? {
      role: permissions.role,
      access_level: permissions.access_level,
      isAdmin: permissions.isAdmin
    } : null
  });

  const menuItems = useMemo(() => {
    console.log('[useModuleMenu] 📊 useMemo executando:', { isLoading, hasPermissions: !!permissions });
    
    // Se ainda está carregando, retorna vazio
    if (isLoading) {
      console.log('[useModuleMenu] ⏳ Ainda carregando permissões...');
      return [];
    }

    // Se não tem permissões mas não está carregando, usar permissões padrão (SuperAdmin)
    const effectivePermissions = permissions || {
      user_id: '',
      access_level: 0, // SuperAdmin
      accessLevelName: 'SuperAdmin',
      role: 'superadmin',
      is_custom: false,
      custom_permissions: null,
      isAdmin: true,
      isSuperAdmin: true,
      canManageUsers: true,
      canManageRoles: true,
      canManageModules: true
    };

    console.log('[useModuleMenu] 🔑 Permissões efetivas:', {
      role: effectivePermissions.role,
      access_level: effectivePermissions.access_level,
      isAdmin: effectivePermissions.isAdmin
    });

    const items = getMenuItems(effectivePermissions);
    console.log('[useModuleMenu] 📋 Itens de menu gerados:', items.length, items);
    
    return items;
  }, [permissions, isLoading]);

  console.log('[useModuleMenu] 📤 Retornando:', { menuItemsCount: menuItems.length, isLoading });

  return {
    menuItems,
    isLoading
  };
}



