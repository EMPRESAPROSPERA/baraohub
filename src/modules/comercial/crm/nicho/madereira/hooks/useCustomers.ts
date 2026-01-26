/**
 * Hook para buscar clientes da tabela mod_comercial_clientes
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
  company_id?: string | null;
  hub_company_id?: string | null;
  hub_unit_id?: string | null;
  customer_type?: 'PF' | 'PJ' | null;
  is_active?: boolean | null;
  created_at: string;
  updated_at: string;
}

/**
 * Identifica se um nome de cliente é na verdade uma descrição de transação financeira
 * Esses "clientes falsos" foram criados incorretamente a partir de cash_entries ou quotes
 */
const isFakeCustomer = (name: string): boolean => {
  if (!name) return false;
  
  const nameLower = name.toLowerCase();
  
  // Padrões conhecidos de "clientes falsos" identificados na migração
  const fakeCustomerPatterns = [
    'tarifa bancária',
    'empréstimo',
    'devolução',
    'devolução cheque',
    'devolução taxa',
    'salários',
    'propaganda',
    'pedido xxx',
    'taxa cheque',
    'cheque',
    '(devolução',
    '(taxa',
  ];
  
  // Verifica se o nome contém algum padrão de transação financeira
  return fakeCustomerPatterns.some(pattern => nameLower.includes(pattern));
};

import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

export const useCustomers = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  // Sync em tempo real para clientes
  useRealtimeSync({
    schema: 'mod_crm',
    table: 'customers', // Fixed: table is customers, not clientes
    queryKey: ['customers', companyScope?.companyId],
    filter: companyScope?.companyId ? `hub_company_id=eq.${companyScope.companyId}` : undefined,
    enabled: !!companyScope?.companyId
  });

  return useQuery({
    queryKey: ['customers', companyScope?.companyId],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        console.log('[useCustomers] ⚠️ companyId não disponível');
        return [];
      }

      console.log('[useCustomers] 🔍 Buscando clientes para empresa:', companyScope.companyId);

      // ✅ CORREÇÃO: Filtro explícito por hub_company_id
      // Como a política RLS usa current_setting que pode não estar definido,
      // fazemos o filtro explícito para garantir que funcione
      const { data, error } = await supabase
        // .schema('mod_crm') - REMOVED: View is in public
        .from('vw_mod_crm_customers')
        .select('*')
        .eq('hub_company_id', companyScope.companyId) // ✅ Filtro explícito por empresa
        .eq('is_active', true)
        .order('created_at', { ascending: false});

      if (error) {
        console.error('[useCustomers] ❌ Erro ao buscar clientes:', error);
        throw error;
      }

      console.log('[useCustomers] 📊 Total retornado pela query:', data?.length || 0);

      // Filtrar "clientes falsos" - descrições financeiras incorretamente criadas como clientes
      const realCustomers = (data || []).filter(customer => {
        const isFake = isFakeCustomer(customer.name || '');
        if (isFake) {
          console.warn('[useCustomers] ⚠️ Cliente falso filtrado:', customer.name);
        }
        return !isFake;
      }) as Customer[];

      console.log('[useCustomers] ✅ Clientes reais encontrados:', realCustomers.length, 'de', data?.length || 0);
      return realCustomers;
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });
};

