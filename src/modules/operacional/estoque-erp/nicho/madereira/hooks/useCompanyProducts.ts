import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

export const useCompanyProducts = (companyId: string | null) => {
  return useQuery({
    queryKey: ['products', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data: items, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      if (!items || items.length === 0) return [];

      const itemIds = items.map(i => i.id);

      // Fetch stock balances separately
      const { data: stockBalances } = await supabase
        .from(TABLES.STOCK_BALANCES)
        .select('product_id, quantity')
        .in('product_id', itemIds);

      const stockMap = new Map((stockBalances || []).map(s => [s.product_id, s]));
      
      // Mapear o saldo para o campo stock_quantity para compatibilidade
      return items.map((product: any) => ({
        ...product,
        stock_quantity: stockMap.get(product.id)?.quantity || 0,
      }));
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    gcTime: 15 * 60 * 1000, 
    refetchOnWindowFocus: false,
  });
};