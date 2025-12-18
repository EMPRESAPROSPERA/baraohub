/**
 * useRouteScope
 * 
 * Hook para detectar se a rota atual é global ou por empresa
 * Baseado no módulo de tenancy e na rota atual
 */

import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { MODULE_TENANT_REGISTRY } from '@/modules/_meta/module-tenancy';

/**
 * Determina se a rota atual é global ou por empresa
 * @returns Objeto com informações sobre o escopo da rota atual
 */
export function useRouteScope() {
  const location = useLocation();
  
  const routeScope = useMemo(() => {
    // Extrair o módulo da rota (ex: /configuracoes -> configuracoes)
    const pathParts = location.pathname.split('/').filter(Boolean);
    const moduleId = pathParts[0] || 'dashboard';
    
    // Buscar configuração do módulo no registry
    const moduleConfig = MODULE_TENANT_REGISTRY.find(
      (m) => m.moduleId === moduleId
    );
    
    // Se não encontrou configuração, assumir que não é global
    if (!moduleConfig) {
      return {
        isGlobal: false,
        moduleId,
        defaultScope: null,
        supportedScopes: [],
      };
    }
    
    // Verificar se o escopo padrão é global
    // Se defaultScope é 'global', então é global
    const isGlobal = moduleConfig.defaultScope === 'global';
    
    console.log('[useRouteScope] 🔍 Escopo detectado:', {
      pathname: location.pathname,
      moduleId,
      defaultScope: moduleConfig.defaultScope,
      isGlobal,
    });
    
    return {
      isGlobal,
      moduleId,
      defaultScope: moduleConfig.defaultScope,
      supportedScopes: moduleConfig.supportedScopes,
    };
  }, [location.pathname]);
  
  return routeScope;
}

