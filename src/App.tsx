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
  // 🚀 Inicializar Sistema Core
  useEffect(() => {
    initializeBaraoHub();
  }, []);

  // 🔄 Setup listeners globais
  useEffect(() => {
    return setupGlobalListeners();
  }, []);

  return <AppProviders />;
};

export default App;

