import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

/**
 * Hook para buscar bitolas (calibers) distintas já cadastradas no banco
 * para a empresa atual
 */
export const useWoodCalibers = (companyId: string | null | undefined) => {
  return useQuery({
    queryKey: ['wood-calibers', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('wood_caliber')
        .eq('hub_company_id', companyId)
        .not('wood_caliber', 'is', null)
        .neq('wood_caliber', '');

      if (error) throw error;

      // Extrair valores únicos e ordenar
      const uniqueCalibers = Array.from(
        new Set(data.map(p => p.wood_caliber).filter(Boolean))
      ).sort();

      return uniqueCalibers as string[];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
};
