/**
 * Hook para listar funis disponíveis - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface AvailableFunnel {
  id: string;
  name: string;
  description?: string | null;
  type?: string | null;
  color?: string | null;
  is_active?: boolean;
  hub_company_id?: string;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
}

export const useAvailableFunnels = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['available-funnels', companyId],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_crm_funnels')
        .select('*')
        .eq('is_active', true);

      // Filtrar por empresa se disponível
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      return data as AvailableFunnel[];
    },
    enabled: !!companyId,
  });
};

