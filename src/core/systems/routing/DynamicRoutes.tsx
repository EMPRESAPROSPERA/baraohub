// @ts-nocheck
/**
 * Sistema de Rotas Dinâmicas
 * Registra rotas automaticamente com base nos módulos descobertos
 */

import React, { Suspense } from 'react';
import { Route } from 'react-router-dom';
import { useModules } from '@/core/systems/module-loader/hooks/useModules';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingSpinner } from '@/core/ui/components/LoadingSpinner';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import type { ModuleConfig, RouteConfig } from '@/core/systems/module-loader/types';

/**
 * Hook que retorna rotas dinâmicas com base nos módulos
 * Usado diretamente dentro de <Routes>
 */
export function useDynamicRoutes() {
  console.log('[BOOT 22] useDynamicRoutes start');
  const modules = useModules(); // Reativo - atualiza quando módulos são carregados
  console.log('[BOOT 23] useDynamicRoutes after useModules', {
    modulesCount: modules.length,
  });
  
  // console.log('[DynamicRoutes] 🎯 Registrando rotas de', modules.length, 'módulos');
  
  // useMemo para evitar re-renderizar rotas desnecessariamente
  return React.useMemo(() => {
    const routes: React.ReactNode[] = [];
    
    modules.forEach((module) => {
      if (!module.routes || module.routes.length === 0) {
        return;
      }
      
      // console.log(`[DynamicRoutes] 📍 Módulo ${module.name}: ${module.routes.length} rota(s)`);
      
      module.routes.forEach((route) => {
        routes.push(renderRoute(route, module));
      });
    });
    
    // console.log('[DynamicRoutes] ✅ Total de rotas geradas:', routes.length);
    return routes;
  }, [modules]); // Re-executa quando módulos mudarem
}

/**
 * Componente auxiliar que renderiza rotas dinamicamente
 * @deprecated Use useDynamicRoutes() diretamente
 */
export function DynamicRoutes() {
  return <>{useDynamicRoutes()}</>;
}

/**
 * Renderiza uma rota individual com proteção e lazy loading
 */
function renderRoute(route: RouteConfig, module: ModuleConfig): React.ReactNode {
  const key = `${module.id}-${route.path}`;
  
  // Componente já vem lazy do módulo
  const Component = route.component;
  
  // Determina se precisa de autenticação (default é true)
  const requiresAuth = route.requiresAuth !== false;
  
  // Determina se precisa de layout (default é true)
  const useLayout = route.useLayout !== false;
  
  // console.log(`[DynamicRoutes] 📍 Registrando rota: ${route.path} (módulo: ${module.name})`);
  
  // Componente com suspense
  const componentWithSuspense = (
    <Suspense fallback={<LoadingSpinner />}>
      <Component />
    </Suspense>
  );
  
  // Componente com layout (se necessário)
  const componentWithLayout = useLayout ? (
    <ModularLayout>
      {componentWithSuspense}
    </ModularLayout>
  ) : componentWithSuspense;
  
  return (
    <Route
      key={key}
      path={route.path}
      element={
        requiresAuth ? (
          <ProtectedRoute>
            {componentWithLayout}
          </ProtectedRoute>
        ) : (
          componentWithLayout
        )
      }
    />
  );
}

