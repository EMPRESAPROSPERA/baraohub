import { QueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';

/**
 * QueryClient configuration — Padrão API-First
 *
 * - staleTime: 5 min — dados permanecem frescos sem refetch
 * - gcTime: 10 min — tempo de cache em memória
 * - refetchOnWindowFocus: false — evita refetch ao trocar de aba
 * - retry: inteligente — não retenta 4xx (client errors), só 5xx e network errors
 * - Cache vinculado à empresa ativa via queryKey (todas queries incluem companyId)
 * - Backend ThrottlerModule: 100 req/min por IP
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,   // 5 minutos
      gcTime: 10 * 60 * 1000,     // 10 minutos
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: (failureCount, error) => {
        // Não retenta erros de cliente (4xx)
        const axiosError = error as AxiosError;
        if (axiosError?.response?.status && axiosError.response.status < 500) {
          return false;
        }
        // Tenta mais 1 vez para erros de rede e 5xx
        return failureCount < 1;
      },
      retryDelay: (attemptIndex) => Math.min(500 * 2 ** attemptIndex, 3000),
    },
  },
});

