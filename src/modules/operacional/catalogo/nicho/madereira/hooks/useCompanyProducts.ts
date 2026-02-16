import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

export const useCompanyProducts = (companyId: string | null) => {
  return useQuery({
    queryKey: ['products', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      // [MIGRAÇÃO BACKEND] Chamando API NestJS em vez do Supabase direto
      // Endpoint: GET /v1/products
      const { data } = await api.get('/products');
      
      // O backend já retorna os dados formatados, mas por enquanto vamos assumir
      // que ele retorna a lista flat. Se precisar de adaptação, fazemos aqui.
      return data;
    },
    enabled: !!companyId,
    staleTime: 1 * 60 * 1000, // Reduzi para testar mais rápido
    gcTime: 5 * 60 * 1000, 
    refetchOnWindowFocus: false,
  });
};