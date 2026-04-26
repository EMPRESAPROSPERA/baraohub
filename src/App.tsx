import { useEffect } from 'react';
import { AppProviders } from '@/app/providers';
import { initializeBaraoHub, setupGlobalListeners } from '@/app/bootstrap';

/**
 * App - Componente raiz da aplicação
 * Responsabilidades:
 * - Inicializar sistema core
 * - Setup de listeners globais
 * - Renderizar provider structure
 */

const App = () => {
  console.log('[BOOT 05] App.tsx component start');

  // 🚀 Inicializar Sistema Core (sempre — após login o usuário vai para /home
  // dentro do mesmo BrowserRouter, e os módulos precisam estar prontos).
  useEffect(() => {
    console.log('[BOOT 06] App.tsx initializeBaraoHub effect');
    initializeBaraoHub();
  }, []);

  // 🔄 Setup listeners globais
  useEffect(() => {
    console.log('[BOOT 07] App.tsx setupGlobalListeners effect');
    return setupGlobalListeners();
  }, []);

  return <AppProviders />;
};

export default App;
