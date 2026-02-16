import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

interface UseCustomersOptions {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface Customer {
  id: string;
  name: string;
  document: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  customer_type: string;
  full_address: string;
}

export const useCustomers = (companyId: string | null, options: UseCustomersOptions = {}) => {
  const { 
    page = 1, 
    pageSize = 20, 
    search = '' 
  } = options;

  return useQuery({
    queryKey: ['customers', companyId, page, pageSize, search],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };
      
      try {
        const { data } = await api.get('/customers', {
          params: {
            companyId,
            page,
            pageSize,
            search,
          }
        });
        
        return { 
          items: data.items || [], 
          count: data.total || 0 
        };
      } catch (error) {
        console.error("Erro ao buscar clientes:", error);
        return { items: [], count: 0 };
      }
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    refetchOnWindowFocus: false,
  });
};
