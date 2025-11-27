/**
 * Hook para buscar clientes da tabela customers
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { TABLES } from '@/core/utils/supabase-tables';

export interface Customer {
  id: string;
  name: string;
  document?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  company_id: string;
  hub_company_id?: string | null;
  customer_type?: string | null;
  created_at: string;
  updated_at: string;
}

export const useCustomers = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['customers', companyScope?.companyId],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        console.log('[useCustomers] ⚠️ companyId não disponível');
        return [];
      }

      console.log('[useCustomers] 🔍 Buscando clientes para company:', companyScope.companyId);

      const { data, error } = await supabase
        .from(TABLES.CLIENTES)
        .select('*')
        .eq('company_id', companyScope.companyId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[useCustomers] ❌ Erro ao buscar clientes:', error);
        throw error;
      }

      console.log('[useCustomers] ✅ Clientes encontrados:', data?.length || 0);
      return (data || []) as Customer[];
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });
};

