import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export const useMarketingCampaigns = () => {
  // ✅ CORRIGIDO: Usar useCompanyScope ao invés de buscar company_id do core_profiles
  const { data: scopeData } = useCompanyScope();
  const companyId = scopeData?.companyId;

  return useQuery({
    queryKey: ['marketing-campaigns', companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      // ✅ CORRIGIDO: Usar hub_company_id (novo modelo multi-tenant)
      const { data, error } = await supabase
        .from('vw_mod_marketing_campaigns')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos (gcTime substituiu cacheTime no TanStack Query v5)
  });
};
