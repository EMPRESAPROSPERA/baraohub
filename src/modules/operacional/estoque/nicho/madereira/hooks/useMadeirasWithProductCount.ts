import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { isEligibleDofDistributionProduct } from '../utils/dofCatalogEligibility';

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

      const { data: woods, error: woodsError } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select('id, popular_name')
        .or(`hub_company_id.eq.${companyId},is_global.eq.true`);

      if (woodsError) {
        console.error('Erro ao buscar espécies:', woodsError);
        throw woodsError;
      }

      // Buscar produtos DOF elegiveis; produtos legados podem estar sem species_id.
      const { data: products, error: productsError } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku, species_id, hub_company_id, is_active, is_wood, dof_required')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .eq('is_wood', true)
        .eq('dof_required', true);

      if (productsError) {
        console.error('Erro ao buscar produtos:', productsError);
        throw productsError;
      }

      const countMap = new Map<string, number>();

      (woods || []).forEach((wood) => {
        const count = (products || []).filter((product) =>
          isEligibleDofDistributionProduct(product, {
            companyId,
            speciesId: wood.id,
            speciesName: wood.popular_name,
          })
        ).length;
        countMap.set(wood.id, count);
      });

      return countMap;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
  });
}
