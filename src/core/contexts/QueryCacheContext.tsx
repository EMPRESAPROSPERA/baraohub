import { ReactNode, createContext, useContext } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface QueryCacheContextType {
  invalidateQueries: (queryKeys: string[]) => void;
  getQueryData: <T>(queryKey: string[]) => T | undefined;
}

const QueryCacheContext = createContext<QueryCacheContextType | undefined>(undefined);

export const QueryCacheProvider = ({ children }: { children: ReactNode }) => {
  console.log('[BOOT 31] QueryCacheProvider start');
  const queryClient = useQueryClient();

  const invalidateQueries = (queryKeys: string[]) => {
    queryKeys.forEach(key => {
      queryClient.invalidateQueries({ queryKey: [key] });
    });
  };

  const getQueryData = <T,>(queryKey: string[]) => {
    return queryClient.getQueryData<T>(queryKey);
  };

  return (
    <QueryCacheContext.Provider value={{ invalidateQueries, getQueryData }}>
      {children}
    </QueryCacheContext.Provider>
  );
};

export const useQueryCache = () => {
  const context = useContext(QueryCacheContext);
  if (!context) {
    throw new Error('useQueryCache must be used within QueryCacheProvider');
  }
  return context;
};
