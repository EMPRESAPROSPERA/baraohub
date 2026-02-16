import { useState, useEffect, createContext, useContext, ReactNode } from 'react';

const IMPERSONATION_VISIBLE_KEY = 'show-impersonation';

interface ImpersonationPreferenceContextType {
  isImpersonationEnabled: boolean;
  setImpersonationEnabled: (enabled: boolean) => void;
}

const ImpersonationPreferenceContext = createContext<ImpersonationPreferenceContextType | undefined>(undefined);

export function ImpersonationPreferenceProvider({ children }: { children: ReactNode }) {
  const [isImpersonationEnabled, setIsImpersonationEnabled] = useState<boolean>(() => {
    // Inicializa com o valor do localStorage, padrão é true (ativado)
    const stored = localStorage.getItem(IMPERSONATION_VISIBLE_KEY);
    return stored === null ? true : stored === 'true';
  });

  useEffect(() => {
    // Salva no localStorage sempre que mudar
    localStorage.setItem(IMPERSONATION_VISIBLE_KEY, String(isImpersonationEnabled));
  }, [isImpersonationEnabled]);

  return (
    <ImpersonationPreferenceContext.Provider value={{ isImpersonationEnabled, setImpersonationEnabled: setIsImpersonationEnabled }}>
      {children}
    </ImpersonationPreferenceContext.Provider>
  );
}

export function useImpersonationPreference() {
  const context = useContext(ImpersonationPreferenceContext);
  if (context === undefined) {
    throw new Error('useImpersonationPreference deve ser usado dentro de um ImpersonationPreferenceProvider');
  }
  return context;
}
