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

      // 1. Buscar todas as madeiras para ter o mapa de ID -> Nome
      const { data: woods, error: woodsError } = await supabase
        .from(TABLES.MADEIRAS)
        .select('id, nome_popular')
        .eq('hub_company_id', companyId);

      if (woodsError) throw woodsError;

      // 2. Buscar todos os items do catálogo com material ou madeira_id preenchidos
      const { data: products, error: productsError } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('material, madeira_id')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      if (productsError) {
        console.error('Erro ao buscar produtos:', productsError);
        throw productsError;
      }

      // 3. Normalizar e contar
      const countMap = new Map<string, number>();
      
      // Criar mapa de lookup de nome -> id
      const nameToIdMap = new Map<string, string>();
      (woods || []).forEach(w => {
        if (w.nome_popular) {
          nameToIdMap.set(w.nome_popular.trim().toLowerCase(), w.id);
        }
      });

      // Iterar produtos e incrementar contagem do wood_id correspondente
      (products || []).forEach(p => {
        // Priorizar madeira_id (FK direta)
        if (p.madeira_id) {
          const woodId = p.madeira_id;
          const currentCount = countMap.get(woodId) || 0;
          countMap.set(woodId, currentCount + 1);
        } 
        // Fallback para material (texto Legado)
        else if (p.material) {
          const materialName = p.material.trim().toLowerCase();
          const woodId = nameToIdMap.get(materialName);
          
          if (woodId) {
            const currentCount = countMap.get(woodId) || 0;
            countMap.set(woodId, currentCount + 1);
          }
        }
      });

      return countMap;
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
  });
}


