import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

export const useCompanyProducts = (companyId: string | null) => {
  return useQuery({
    queryKey: ['products', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from(TABLES.PRODUCTS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos - produtos não mudam frequentemente
    gcTime: 15 * 60 * 1000, // 15 minutos - cache longo para produtos
    refetchOnWindowFocus: false,
  });
};