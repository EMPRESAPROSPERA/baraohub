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

      // Buscar todos os produtos ativos com madeira_id
      // Buscar todos os produtos ativos com madeira_id
      const { data: products, error } = await supabase
        .from(TABLES.PRODUCTS)
        .select('madeira_id')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .not('madeira_id', 'is', null);

      if (error) {
        console.error('Erro ao buscar contagem de produtos por madeira:', error);
        throw error;
      }

      // Contar produtos por madeira_id
      const countMap = new Map<string, number>();
      (products || []).forEach(product => {
        if (product.madeira_id) {
          const currentCount = countMap.get(product.madeira_id) || 0;
          countMap.set(product.madeira_id, currentCount + 1);
        }
      });

      return countMap;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}


