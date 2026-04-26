import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * useCompanyProducts
 *
 * [P0 FIX] Bypass da API NestJS legada (nexus-api).
 * A chamada `api.get('/products')` foi substituída pela leitura direta
 * da view oficial `vw_mod_stock_catalog_items` no Supabase, filtrando
 * por `hub_company_id`. Preserva o shape esperado pelos consumidores
 * (StockProductSearch no CRM/Orçamento e AddStockPiecesDialog no DOF/Madeiras).
 */
export const useCompanyProducts = (companyId: string | null) => {
  return useQuery({
    queryKey: ['products', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from('vw_mod_stock_catalog_items')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
