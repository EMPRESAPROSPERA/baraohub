/**
 * Hook para buscar produtos filtrados por espécie de madeira
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import type { ProductBySpecies, ProductProcessingType } from '../types/product-processing.types';

interface UseProductsBySpeciesParams {
  companyId: string;
  speciesId?: string;
  processingType?: ProductProcessingType;
  enabled?: boolean;
}

export function useProductsBySpecies({
  companyId,
  speciesId,
  processingType,
  enabled = true,
}: UseProductsBySpeciesParams) {
  return useQuery({
    queryKey: ['products-by-species', companyId, speciesId, processingType],
    queryFn: async () => {
      let query = supabase
        .schema('mod_stock')
        .from(TABLES.CATALOG_ITEMS)
        .select(`
          *,
          madeira:${TABLES.MADEIRAS}!inner (
            id,
            nome_popular,
            nome_cientifico
          )
        `)
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      if (speciesId) {
        query = query.eq('madeira_id', speciesId);
      }

      if (processingType) {
        query = query.eq('processing_type', processingType);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;

      return (data || []).map(product => ({
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        description: product.description,
        unit_of_measure: product.unit_of_measure,
        price: product.price,
        processing_type: product.processing_type,
        hub_company_id: product.hub_company_id,
        company_id: product.hub_company_id, // Backward compatibility
        is_active: product.is_active,
        wood_essence: product.wood_essence,
        species_id: product.madeira_id,
        popular_name: product.madeira?.nome_popular,
        scientific_name: product.madeira?.nome_cientifico,
      })) as ProductBySpecies[];
    },
    enabled: enabled && !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}
