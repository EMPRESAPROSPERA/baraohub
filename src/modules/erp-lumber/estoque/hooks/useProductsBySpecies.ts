/**
 * Hook para buscar produtos filtrados por espécie de madeira
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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
        .from('v_products_by_species')
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      if (speciesId) {
        query = query.eq('species_id', speciesId);
      }

      if (processingType) {
        query = query.eq('processing_type', processingType);
      }

      const { data, error } = await query.order('product_name');

      if (error) throw error;
      return (data || []) as ProductBySpecies[];
    },
    enabled: enabled && !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}
