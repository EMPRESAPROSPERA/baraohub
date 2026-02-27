/**
 * SettingsProvider - Provider Genérico de Settings
 * 
 * Context provider para gerenciar settings de forma genérica
 */

import React, { ReactNode, createContext, useContext } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Context de Settings
 */
interface SettingsContextValue {
  queryClient: QueryClient;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

/**
 * Props do provider
 */
interface SettingsProviderProps {
  children: ReactNode;
  queryClient?: QueryClient;
}

/**
 * Provider de Settings
 * 
 * Fornece context e QueryClient para todo o sistema de settings
 * 
 * @example
 * ```tsx
 * <SettingsProvider>
 *   <App />
 * </SettingsProvider>
 * ```
 */
export function SettingsProvider({ children, queryClient: externalClient }: SettingsProviderProps) {
  // Usar QueryClient externo ou criar um novo
  const queryClient = externalClient || new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5 minutos
        retry: 1,
      },
    },
  });

  const value: SettingsContextValue = {
    queryClient
  };

  return (
    <SettingsContext.Provider value={value}>
      {externalClient ? (
        children
      ) : (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )}
    </SettingsContext.Provider>
  );
}

/**
 * Hook para acessar o context de settings
 */
export function useSettingsContext() {
  const context = useContext(SettingsContext);
  
  if (!context) {
    // Retorna valor padrão se não tiver provider
    return {
      queryClient: new QueryClient()
    };
  }
  
  return context;
}



