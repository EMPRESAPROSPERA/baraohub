/**
 * Hook para gerenciar a preferência de visibilidade do sidebar
 * Armazena a preferência no localStorage para persistência
 * Usa Context API para sincronização em tempo real entre componentes
 */

import { ReactNode, createContext, useContext, useEffect, useState } from 'react';

const SIDEBAR_PREFERENCE_KEY = 'sidebar-visible';

interface SidebarPreferenceContextType {
  isSidebarVisible: boolean;
  toggleSidebar: () => void;
  setSidebarVisible: (visible: boolean) => void;
}

const SidebarPreferenceContext = createContext<SidebarPreferenceContextType | undefined>(undefined);

export function SidebarPreferenceProvider({ children }: { children: ReactNode }) {
  const [isSidebarVisible, setIsSidebarVisible] = useState<boolean>(() => {
    // Inicializa com o valor do localStorage, padrão é false (desativado)
    const stored = localStorage.getItem(SIDEBAR_PREFERENCE_KEY);
    return stored === 'true';
  });

  useEffect(() => {
    // Salva no localStorage sempre que mudar
    localStorage.setItem(SIDEBAR_PREFERENCE_KEY, String(isSidebarVisible));
    
    // Dispara um evento customizado para sincronizar entre abas
    window.dispatchEvent(new CustomEvent('sidebar-preference-changed', {
      detail: { visible: isSidebarVisible }
    }));
  }, [isSidebarVisible]);

  // Escuta mudanças de outras abas via storage event
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === SIDEBAR_PREFERENCE_KEY && e.newValue !== null) {
        setIsSidebarVisible(e.newValue === 'true');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const toggleSidebar = () => {
    setIsSidebarVisible(prev => !prev);
  };

  const setSidebarVisible = (visible: boolean) => {
    setIsSidebarVisible(visible);
  };

  return (
    <SidebarPreferenceContext.Provider value={{ isSidebarVisible, toggleSidebar, setSidebarVisible }}>
      {children}
    </SidebarPreferenceContext.Provider>
  );
}

export function useSidebarPreference() {
  const context = useContext(SidebarPreferenceContext);
  if (context === undefined) {
    throw new Error('useSidebarPreference deve ser usado dentro de um SidebarPreferenceProvider');
  }
  return context;
}









