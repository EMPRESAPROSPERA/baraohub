import { useEffect } from 'react'; // cache rebuilt
import { AppProviders } from '@/app/providers';
import { initializeBaraoHub, setupGlobalListeners } from '@/app/bootstrap';

const PUBLIC_AUTH_ROUTE_PATTERN = /^\/(auth(?:\/[^/]+)?|login|reset-password)\/?$/i;

/**
 * App - Componente raiz da aplicação
 * Responsabilidades:
 * - Inicializar sistema core
 * - Setup de listeners globais
 * - Renderizar provider structure
 */

const App = () => {
  console.log('[BOOT 05] App.tsx component start');

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
  const isPublicAuthRoute = PUBLIC_AUTH_ROUTE_PATTERN.test(currentPath);

  // 🚀 Inicializar Sistema Core
  useEffect(() => {
    if (isPublicAuthRoute) {
      console.log('[BOOT 06A] App.tsx skipping initializeBaraoHub on public auth route', { currentPath });
      return;
    }

    console.log('[BOOT 06] App.tsx initializeBaraoHub effect');
    initializeBaraoHub();
  }, [currentPath, isPublicAuthRoute]);

  // 🔄 Setup listeners globais
  useEffect(() => {
    if (isPublicAuthRoute) {
      console.log('[BOOT 07A] App.tsx skipping setupGlobalListeners on public auth route', { currentPath });
      return;
    }

    console.log('[BOOT 07] App.tsx setupGlobalListeners effect');
    return setupGlobalListeners();
  }, [currentPath, isPublicAuthRoute]);

  return <AppProviders />;
};

export default App;


