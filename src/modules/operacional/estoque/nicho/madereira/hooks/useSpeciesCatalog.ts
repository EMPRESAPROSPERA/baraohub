import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

export interface SpeciesCatalog {
  id: string;
  hub_company_id: string;
  popular_name: string;
  scientific_name: string;
  is_global: boolean;
  created_at: string;
  updated_at: string;
}

export function useSpeciesCatalog(companyId?: string) {
  return useQuery({
    queryKey: ['species-catalog', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select('*')
        .or(`is_global.eq.true,hub_company_id.eq.${companyId}`)
        .order('popular_name');

      if (error) throw error;
      return (data || []) as SpeciesCatalog[];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}
