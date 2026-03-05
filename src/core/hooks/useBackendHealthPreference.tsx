import { ReactNode, createContext, useContext, useEffect, useState } from 'react';

const BACKEND_HEALTH_VISIBLE_KEY = 'show-backend-health';

interface BackendHealthPreferenceContextType {
  isBackendHealthVisible: boolean;
  setBackendHealthVisible: (visible: boolean) => void;
}

const BackendHealthPreferenceContext = createContext<BackendHealthPreferenceContextType | undefined>(undefined);

export function BackendHealthPreferenceProvider({ children }: { children: ReactNode }) {
  const [isBackendHealthVisible, setIsBackendHealthVisible] = useState<boolean>(() => {
    // Inicializa com o valor do localStorage, padrão é false (desativado)
    const stored = localStorage.getItem(BACKEND_HEALTH_VISIBLE_KEY);
    return stored === null ? false : stored === 'true';
  });

  useEffect(() => {
    // Salva no localStorage sempre que mudar
    localStorage.setItem(BACKEND_HEALTH_VISIBLE_KEY, String(isBackendHealthVisible));
  }, [isBackendHealthVisible]);

  return (
    <BackendHealthPreferenceContext.Provider value={{ isBackendHealthVisible, setBackendHealthVisible: setIsBackendHealthVisible }}>
      {children}
    </BackendHealthPreferenceContext.Provider>
  );
}

export function useBackendHealthPreference() {
  const context = useContext(BackendHealthPreferenceContext);
  if (context === undefined) {
    throw new Error('useBackendHealthPreference deve ser usado dentro de um BackendHealthPreferenceProvider');
  }
  return context;
}
