/**
 * Hook para buscar leads/deals comerciais da tabela mod_comercial_crm_deals
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface CommercialLead {
  id: string;
  title: string;
  description: string | null;
  stage: string;
  value: number | null;
  priority: string | null;
  assigned_to: string;
  company_id: string | null;
  client_data: any | null;
  created_at: string | null;
  updated_at: string | null;
  created_by: string;
  funnel_id: string;
  estimated_close_date: string | null;
  actual_close_date: string | null;
  tags: string[] | null;
  type: string | null;
}

export const useCommercialLeads = (companyId?: string | null) => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  // Usar companyId do parâmetro ou do scope
  const effectiveCompanyId = companyId || companyScope?.companyId;

  return useQuery({
    queryKey: ['commercial-leads', effectiveCompanyId, companyScope?.hubCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId && !companyScope?.hubCompanyId) {
        console.log('[useCommercialLeads] ⚠️ companyId e hubCompanyId não disponíveis');
        return [];
      }

      console.log('[useCommercialLeads] 🔍 Buscando leads comerciais:', {
        companyId: effectiveCompanyId,
        hubCompanyId: companyScope?.hubCompanyId
      });

      let query = supabase
        .from('mod_comercial_crm_deals')
        .select('*')
        .order('created_at', { ascending: false });

      // Filtrar por hub_company_id (preferencial) ou company_id
      if (companyScope?.hubCompanyId) {
        query = query.eq('hub_company_id', companyScope.hubCompanyId);
      } else if (effectiveCompanyId) {
        query = query.eq('company_id', effectiveCompanyId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('[useCommercialLeads] ❌ Erro ao buscar leads:', error);
        throw error;
      }

      console.log('[useCommercialLeads] ✅ Leads encontrados:', data?.length || 0);
      return (data || []) as CommercialLead[];
    },
    enabled: isCompanyScopeReady && (!!effectiveCompanyId || !!companyScope?.hubCompanyId),
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });
};
