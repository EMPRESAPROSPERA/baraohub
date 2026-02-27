/**
 * Hook Universal para Queries Multi-Tenant
 * 
 * Substitui queries antigas com company_id por queries compatíveis
 * com o novo modelo (hub_company_id).
 * 
 * USO:
 * ```typescript
 * const query = useMultiTenantQuery(supabase.from('mod_finance_sales'));
 * const { data } = await query.select('*');
 * ```
 */

import { useCompanyScope } from './useCompanyScope';
import { SupabaseClient } from '@supabase/supabase-js';

export interface MultiTenantQueryOptions {
  /**
   * Se TRUE, usa hub_company_id (novo modelo)
   * Se FALSE, usa company_id (modelo antigo - retrocompatibilidade)
   * @default true
   */
  useNewModel?: boolean;
  
  /**
   * Se TRUE, permite queries sem filtro de empresa (apenas para admins)
   * @default false
   */
  allowGlobal?: boolean;
  
  /**
   * Filtrar também por unidade de negócio (hub_unit_id)
   */
  unitId?: string | null;
}

/**
 * Adiciona filtros multi-tenant a uma query Supabase
 */
export function useMultiTenantQuery<T = unknown>(
  query: unknown,
  options: MultiTenantQueryOptions = {}
) {
  const { data: companyScope, isAdmin } = useCompanyScope();
  const { useNewModel = true, allowGlobal = false, unitId } = options;
  
  const companyId = companyScope?.companyId;
  
  console.log('[useMultiTenantQuery] Configurando query:', {
    hasCompanyId: !!companyId,
    isAdmin,
    useNewModel,
    allowGlobal,
    unitId
  });

  // Se é admin e permite global, retornar query sem filtro
  if (isAdmin && allowGlobal && !companyId) {
    console.log('[useMultiTenantQuery] ⚠️  Query GLOBAL (admin mode)');
    return query;
  }

  // Se não tem companyId, lançar erro
  if (!companyId) {
    console.error('[useMultiTenantQuery] ❌ ERRO: Nenhuma empresa selecionada');
    throw new Error('Multi-tenant query requer empresa selecionada');
  }

  // Aplicar filtro de empresa
  const columnName = useNewModel ? 'hub_company_id' : 'company_id';
  let filteredQuery = query.eq(columnName, companyId);
  
  console.log(`[useMultiTenantQuery] ✅ Filtro aplicado: ${columnName} = ${companyId}`);

  // Se especificou unidade, filtrar também
  if (unitId) {
    filteredQuery = filteredQuery.eq('hub_unit_id', unitId);
    console.log(`[useMultiTenantQuery] ✅ Filtro de unidade: hub_unit_id = ${unitId}`);
  }

  return filteredQuery;
}

/**
 * Helper para queries rápidas
 * 
 * USO:
 * ```typescript
 * const { data } = await withCompanyFilter(
 *   supabase.from('mod_finance_sales').select('*')
 * );
 * ```
 */
export function withCompanyFilter<T = unknown>(
  query: unknown,
  companyId: string | null | undefined,
  options: Omit<MultiTenantQueryOptions, 'allowGlobal'> = {}
) {
  if (!companyId) {
    throw new Error('withCompanyFilter: company_id é obrigatório');
  }

  const { useNewModel = true, unitId } = options;
  const columnName = useNewModel ? 'hub_company_id' : 'company_id';
  
  let filteredQuery = query.eq(columnName, companyId);
  
  if (unitId) {
    filteredQuery = filteredQuery.eq('hub_unit_id', unitId);
  }

  return filteredQuery;
}

/**
 * Hook para obter configuração multi-tenant atual
 */
export function useMultiTenantConfig() {
  const { data: companyScope, isAdmin, companies } = useCompanyScope();
  
  return {
    companyId: companyScope?.companyId || null,
    companyCode: companyScope?.companyCode || null,
    isAdmin,
    hasMultipleCompanies: companies.length > 1,
    canAccessGlobal: isAdmin && companies.length > 1,
    
    // Helpers
    canAccessCompany: (companyId: string) => {
      if (isAdmin) return true;
      return companyScope?.companyId === companyId;
    },
  };
}

export default useMultiTenantQuery;

