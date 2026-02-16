import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

/**
 * Hook para buscar quantos produtos cada madeira tem associados
 * Retorna um Map<madeiraId, quantidadeDeProdutos>
 */
export function useMadeirasWithProductCount() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery<Map<string, number>>({
    queryKey: ['madeiras-product-count-v3', companyId],
    queryFn: async () => {
      if (!companyId) return new Map();

      // 1. Buscar todas as madeiras para ter a lista de IDs válidos
      const { data: woods, error: woodsError } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select('id, popular_name')
        .or(`hub_company_id.eq.${companyId},is_global.eq.true`);

      if (woodsError) throw woodsError;

      // 2. Buscar produtos que tenham species_id (antigo madeira_id)
      const { data: products, error: productsError } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('species_id')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .not('species_id', 'is', null);

      if (productsError) {
        console.error('Erro ao buscar produtos:', productsError);
        throw productsError;
      }

      // 3. Contar
      const countMap = new Map<string, number>();
      
      (products || []).forEach(p => {
        if (p.species_id) {
          const woodId = p.species_id;
          const currentCount = countMap.get(woodId) || 0;
          countMap.set(woodId, currentCount + 1);
        }
      });

      return countMap;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
  });
}


