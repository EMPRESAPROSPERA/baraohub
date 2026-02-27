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
  created_at?: string; // Adding created_at for frontend compatibility
  entity_type?: 'PF' | 'PJ'; // Adding entity_type for frontend compatibility
}

export const useCustomers = (companyId: string | null, options: UseCustomersOptions = {}) => {
  const { 
    page = 1, 
    pageSize = 50, 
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
        
        // Map backend DTO to frontend interface if needed
        const items = (data.items || []).map((item: unknown) => ({
             ...item,
             // Adapter to match existing component expectations
             entity_type: item.customer_type === 'PJ' ? 'PJ' : 'PF', 
        }));

        return { 
          items: items, 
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
