import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/core/lib/supabase';
import { Quotation, SalesRepository } from '@/modules/comercial/vendas/shared/repositories/SalesRepository';

interface UseSalesOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: 'wood' | 'furniture' | string;
}

export type { Quotation as SalesQuotation };

export const useSales = (companyId: string | null, options: UseSalesOptions = {}, queryOptions: unknown = {}) => {
  const { 
    page = 1, 
    pageSize = 20, 
    search = '',
    type
  } = options;

  const queryClient = useQueryClient();

  // Realtime subscription (Listening to the physical table or its representative in realtime)
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel(`sales-changes-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          filter: `hub_company_id=eq.${companyId}`
        } as unknown, // Filter for realtime
        () => {
          queryClient.invalidateQueries({ queryKey: ['sales'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, queryClient]);

  const query = useQuery<{items: Quotation[], count: number}>({
    ...queryOptions,
    queryKey: ['sales', companyId, page, pageSize, search, type],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };
      
      const response = await SalesRepository.list({
        companyId,
        page,
        pageSize,
        search,
        type
      });

      return { 
        items: response.items, 
        count: response.total 
      };
    },
    enabled: !!companyId && (queryOptions.enabled !== false),
  });

  const useCreateSale = () => useMutation({
    mutationFn: (data: Partial<Quotation>) => SalesRepository.create(data, companyId || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    }
  });

  const useUpdateSale = (id: string | undefined) => useMutation({
    mutationFn: (data: Partial<Quotation>) => {
      if (!id) throw new Error("ID is required for update");
      return SalesRepository.update(id, data, companyId || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    }
  });

  const useDeleteSale = () => useMutation({
    mutationFn: (id: string) => SalesRepository.delete(id, companyId || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    }
  });

  return {
    ...query,
    useCreateSale,
    useUpdateSale,
    useDeleteSale
  };
};

