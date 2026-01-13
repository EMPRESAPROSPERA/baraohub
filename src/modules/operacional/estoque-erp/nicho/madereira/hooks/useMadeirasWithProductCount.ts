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
    queryKey: ['madeiras-product-count', companyId],
    queryFn: async () => {
      if (!companyId) return new Map();

      // Buscar todos os items do catálogo que têm species_id definido
      const { data: products, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('species_id')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .not('species_id', 'is', null);

      if (error) {
        console.error('Erro ao buscar contagem de produtos por madeira:', error);
        throw error;
      }

      // Contar produtos por species_id
      const countMap = new Map<string, number>();
      (products || []).forEach(product => {
        if (product.species_id) {
          const currentCount = countMap.get(product.species_id) || 0;
          countMap.set(product.species_id, currentCount + 1);
        }
      });

      return countMap;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}


