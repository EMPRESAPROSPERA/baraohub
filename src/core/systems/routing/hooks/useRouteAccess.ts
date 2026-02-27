/**
 * Hook para Verificação de Acesso a Rotas/Módulos
 * Uso interno em componentes de página
 */

import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export function useRouteAccess(moduleId: string) {
  const { data: permissions, isLoading } = useUserPermissions();
  const navigate = useNavigate();

  const canAccess = useMemo(() => {
    if (isLoading || !permissions) return false;
    return ModuleAccessService.canAccessByLevel(moduleId, permissions.access_level);
  }, [moduleId, permissions, isLoading]);

  const redirectIfNoAccess = useCallback(() => {
    if (!isLoading && !canAccess) {
      navigate('/sem-permissao', {
        replace: true,
        state: { 
          moduleId, 
          from: window.location.pathname 
        }
      });
    }
  }, [canAccess, isLoading, moduleId, navigate]);

  return { 
    canAccess, 
    isLoading, 
    redirectIfNoAccess 
  };
}

