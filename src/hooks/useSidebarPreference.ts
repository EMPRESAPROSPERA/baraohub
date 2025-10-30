/**
 * Hook para gerenciar a preferência de visibilidade do sidebar
 * Armazena a preferência no localStorage para persistência
 */

import { useState, useEffect } from 'react';

const SIDEBAR_PREFERENCE_KEY = 'sidebar-visible';

export function useSidebarPreference() {
  const [isSidebarVisible, setIsSidebarVisible] = useState<boolean>(() => {
    // Inicializa com o valor do localStorage, padrão é false (desativado)
    const stored = localStorage.getItem(SIDEBAR_PREFERENCE_KEY);
    return stored === 'true';
  });

  useEffect(() => {
    // Salva no localStorage sempre que mudar
    localStorage.setItem(SIDEBAR_PREFERENCE_KEY, String(isSidebarVisible));
  }, [isSidebarVisible]);

  const toggleSidebar = () => {
    setIsSidebarVisible(prev => !prev);
  };

  const setSidebarVisible = (visible: boolean) => {
    setIsSidebarVisible(visible);
  };

  return {
    isSidebarVisible,
    toggleSidebar,
    setSidebarVisible
  };
}

