import { QueryClient } from '@tanstack/react-query';

/**
 * QueryClient configuration
 * - staleTime: 5 minutes - dados permanecem frescos
 * - gcTime: 10 minutes - tempo de cache
 * - refetchOnWindowFocus: false - Não recarregar ao focar janela
 * - Cache vinculado à empresa ativa via queryKey (todas queries incluem companyId)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutos
      gcTime: 10 * 60 * 1000, // 10 minutos
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: 1, // Tentar novamente apenas 1 vez
    },
  },
});
