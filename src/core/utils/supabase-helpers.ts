/**
 * Helper para garantir isolamento multi-tenant em queries Supabase
 */

import { SupabaseClient } from '@supabase/supabase-js';

/**
 * Aplica filtro de company_id em queries Supabase
 * @param query - Query builder do Supabase
 * @param companyId - ID da empresa atual
 * @returns Query com filtro de company_id aplicado
 */
export function withCompany<T>(
  query: unknown,
  companyId: string | null | undefined
) {
  if (!companyId) {
    throw new Error('Company ID is required for multi-tenant queries');
  }
  return query.eq('hub_company_id', companyId);
}

/**
 * Hook para criar queries com company_id automaticamente
 * Uso: const query = withCompanyScope(supabase.from('table_name'), companyData.companyId)
 */
export function withCompanyScope(
  query: unknown,
  companyId: string | null | undefined
) {
  return withCompany(query, companyId);
}
