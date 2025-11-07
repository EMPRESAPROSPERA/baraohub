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
  user_id?: string;
  created_at?: string;
  updated_at?: string;
  is_global?: boolean;
  scope_set_id?: string | null;
}

/**
 * Hook para buscar funis disponíveis filtrados por empresa:
 * - Funis GLOBAIS (is_global = true)
 * - Funis da EMPRESA atual
 * - Funis de GRUPOS que a empresa pertence
 */
export const useAvailableFunnels = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['available-funnels', companyId],
    queryFn: async () => {
      console.log('[useAvailableFunnels] 🔍 Buscando funis para empresa:', companyId);
      
      // 1. Buscar funis GLOBAIS
      const { data: globalFunnels, error: globalError } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('is_global', true)
        .eq('is_active', true)
        .order('name');

      if (globalError) {
        console.error('[useAvailableFunnels] ❌ Erro ao buscar funis globais:', globalError);
        throw globalError;
      }

      console.log('[useAvailableFunnels] ✅ Funis globais:', globalFunnels?.length || 0);

      // Se não tem empresa, retornar apenas globais
      if (!companyId) {
        console.log('[useAvailableFunnels] ⚠️ Sem empresa, retornando apenas globais');
        return (globalFunnels || []) as AvailableFunnel[];
      }

      // 2. Buscar scope_sets que incluem esta empresa
      const { data: scopeSetMembers, error: membersError } = await supabase
        .from('core_hub_scope_set_members')
        .select('scope_set_id')
        .eq('company_id', companyId);

      if (membersError) {
        console.error('[useAvailableFunnels] ❌ Erro ao buscar scope_sets:', membersError);
        return (globalFunnels || []) as AvailableFunnel[];
      }

      const scopeSetIds = (scopeSetMembers || []).map(m => m.scope_set_id);
      console.log('[useAvailableFunnels] 📋 Scope sets da empresa:', scopeSetIds.length);

      // 3. Buscar funis vinculados aos scope_sets
      let companyFunnels: AvailableFunnel[] = [];
      if (scopeSetIds.length > 0) {
        const { data: scopedFunnels, error: scopedError } = await supabase
          .from('mod_comercial_crm_funnels')
          .select('*')
          .in('scope_set_id', scopeSetIds)
          .eq('is_active', true)
          .order('name');

        if (scopedError) {
          console.error('[useAvailableFunnels] ❌ Erro ao buscar funis com escopo:', scopedError);
        } else {
          companyFunnels = (scopedFunnels || []) as AvailableFunnel[];
          console.log('[useAvailableFunnels] ✅ Funis da empresa:', companyFunnels.length);
        }
      }

      // 4. Combinar e remover duplicatas
      const allFunnels = [...(globalFunnels || []), ...companyFunnels];
      const uniqueFunnels = Array.from(
        new Map(allFunnels.map(f => [f.id, f])).values()
      );

      console.log('[useAvailableFunnels] 🎯 Total disponível:', uniqueFunnels.length, {
        globais: globalFunnels?.length || 0,
        empresa: companyFunnels.length,
        total: uniqueFunnels.length
      });

      return uniqueFunnels as AvailableFunnel[];
    },
  });
};
