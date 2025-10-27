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

  const menuItems = useMemo(() => {
    if (isLoading || !permissions) {
      return [];
    }

    return getMenuItems(permissions);
  }, [permissions, isLoading]);

  return {
    menuItems,
    isLoading
  };
}



