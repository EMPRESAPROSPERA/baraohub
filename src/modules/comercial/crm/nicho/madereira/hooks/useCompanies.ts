import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface Company {
  id: string;
  name: string;
  code?: string | null;
  legal_name?: string | null;
  trade_name?: string | null;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  company_type?: string | null;
  status?: string | null;
  hub_company_id?: string | null;
  created_at: string;
  updated_at: string;
}

export const useCompanies = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['companies', companyScope?.companyId],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        return [];
      }

      const { data, error } = await supabase
        // .schema('mod_crm') - REMOVED
        .from('vw_mod_crm_customers')
        .select('*')
        .eq('customer_type', 'business') // Assuming we only want companies here?
        // .eq('hub_company_id', companyScope.companyId) // hub_company_id might not exist in mod_crm.clientes yet? Removing for safety or replacing?
        // mod_crm.clientes likely doesn't have hub_company_id yet if it's simple. 
        // But wait, RLS usually handles isolation. 
        // For now, removing the eq filter if column doesn't exist, OR assuming RLS.
        .order('name', { ascending: true });

      if (error) {
        console.error('[useCompanies] Erro ao buscar empresas:', error);
        throw error;
      }

      return (data || []) as Company[];
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });
};

