/**
 * DatabaseProvider - Provider Genérico de Database Config
 * 
 * Context provider para gerenciar configuração de banco de dados
 */

import React, { ReactNode, createContext, useContext, useState } from 'react';
import { ConnectionStatus, DatabaseConfig } from './types';

/**
 * Context de Database Config
 */
interface DatabaseConfigContextValue {
  config: DatabaseConfig | null;
  status: ConnectionStatus;
  setConfig: (config: DatabaseConfig) => void;
  setStatus: (status: ConnectionStatus) => void;
}

const DatabaseConfigContext = createContext<DatabaseConfigContextValue | undefined>(undefined);

/**
 * Props do provider
 */
interface DatabaseProviderProps {
  children: ReactNode;
  initialConfig?: DatabaseConfig;
}

/**
 * Provider de Database Config
 * 
 * @example
 * ```tsx
 * <DatabaseProvider initialConfig={supabaseConfig}>
 *   <App />
 * </DatabaseProvider>
 * ```
 */
export function DatabaseProvider({ children, initialConfig }: DatabaseProviderProps) {
  const [config, setConfig] = useState<DatabaseConfig | null>(initialConfig || null);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');

  const value: DatabaseConfigContextValue = {
    config,
    status,
    setConfig,
    setStatus
  };

  return (
    <DatabaseConfigContext.Provider value={value}>
      {children}
    </DatabaseConfigContext.Provider>
  );
}

/**
 * Hook para acessar o context de database config
 */
export function useDatabaseConfigContext() {
  const context = useContext(DatabaseConfigContext);
  
  if (!context) {
    // Retorna valor padrão se não tiver provider
    return {
      config: null,
      status: 'disconnected' as ConnectionStatus,
      setConfig: () => {},
      setStatus: () => {}
    };
  }
  
  return context;
}



