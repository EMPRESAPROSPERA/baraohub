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

export const useCustomers = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['customers', companyScope?.companyId, companyScope?.hubCompanyId],
    queryFn: async () => {
      if (!companyScope?.companyId && !companyScope?.hubCompanyId) {
        console.log('[useCustomers] ⚠️ companyId e hubCompanyId não disponíveis');
        return [];
      }

      console.log('[useCustomers] 🔍 Buscando clientes:', {
        companyId: companyScope?.companyId,
        hubCompanyId: companyScope?.hubCompanyId
      });

      let query = supabase
        .from(TABLES.CLIENTES)
        .select('*')
        .order('created_at', { ascending: false });

      // Filtrar por company_id (a política RLS já filtra por hub_company_id)
      // A tabela mod_comercial_clientes tem ambos os campos para compatibilidade
      if (companyScope?.companyId) {
        // Tentar filtrar por company_id primeiro (legacy)
        query = query.eq('company_id', companyScope.companyId);
      }

      // Filtrar apenas clientes ativos (se o campo existir)
      query = query.eq('is_active', true);

      const { data, error } = await query;

      if (error) {
        console.error('[useCustomers] ❌ Erro ao buscar clientes:', error);
        throw error;
      }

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
    enabled: isCompanyScopeReady && (!!companyScope?.companyId || !!companyScope?.hubCompanyId),
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });
};

