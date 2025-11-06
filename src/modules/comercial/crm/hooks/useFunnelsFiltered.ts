import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { Funnel } from './useFunnels';

/**
 * Hook para buscar funis filtrados por contexto da empresa:
 * 1. Funis GLOBAIS (is_global = true)
 * 2. Funis da EMPRESA atual (via scope_set)
 * 3. Funis de GRUPOS que a empresa pertence (via scope_set)
 */
export const useFunnelsFiltered = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['funnels-filtered', companyId],
    queryFn: async () => {
      console.log('[useFunnelsFiltered] 🔍 Buscando funis para empresa:', companyId);

      // 1. Buscar TODOS os funis globais
      const { data: globalFunnels, error: globalError } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('is_global', true)
        .eq('is_active', true)
        .order('name');

      if (globalError) {
        console.error('[useFunnelsFiltered] ❌ Erro ao buscar funis globais:', globalError);
        throw globalError;
      }

      console.log('[useFunnelsFiltered] ✅ Funis globais:', globalFunnels?.length || 0);

      // Se não tem empresa selecionada, retornar apenas globais
      if (!companyId) {
        console.log('[useFunnelsFiltered] ⚠️ Sem empresa selecionada, retornando apenas globais');
        return (globalFunnels || []) as Funnel[];
      }

      // 2. Buscar scope_sets que incluem esta empresa
      const { data: scopeSetMembers, error: membersError } = await supabase
        .from('core_hub_scope_set_members')
        .select('scope_set_id')
        .eq('company_id', companyId);

      if (membersError) {
        console.error('[useFunnelsFiltered] ❌ Erro ao buscar scope_set_members:', membersError);
        // Retornar apenas globais em caso de erro
        return (globalFunnels || []) as Funnel[];
      }

      const scopeSetIds = (scopeSetMembers || []).map(m => m.scope_set_id);
      console.log('[useFunnelsFiltered] 📋 Scope sets da empresa:', scopeSetIds.length);

      // 3. Buscar funis vinculados a esses scope_sets
      let companyFunnels: Funnel[] = [];
      if (scopeSetIds.length > 0) {
        const { data: scopedFunnels, error: scopedError } = await supabase
          .from('mod_comercial_crm_funnels')
          .select('*')
          .in('scope_set_id', scopeSetIds)
          .eq('is_active', true)
          .order('name');

        if (scopedError) {
          console.error('[useFunnelsFiltered] ❌ Erro ao buscar funis com escopo:', scopedError);
        } else {
          companyFunnels = (scopedFunnels || []) as Funnel[];
          console.log('[useFunnelsFiltered] ✅ Funis com escopo da empresa:', companyFunnels.length);
        }
      }

      // 4. Combinar globais + empresa (sem duplicatas)
      const allFunnels = [...(globalFunnels || []), ...companyFunnels];
      const uniqueFunnels = Array.from(
        new Map(allFunnels.map(f => [f.id, f])).values()
      );

      console.log('[useFunnelsFiltered] 🎯 Total de funis disponíveis:', uniqueFunnels.length, {
        globais: globalFunnels?.length || 0,
        empresa: companyFunnels.length,
        total: uniqueFunnels.length
      });

      return uniqueFunnels as Funnel[];
    },
    enabled: true, // Sempre habilitado, mas retorna apenas globais se não tiver empresa
  });
};

/**
 * Hook para buscar funis ATIVOS filtrados (para uso em selects/dropdowns)
 */
export const useAvailableFunnelsFiltered = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['available-funnels-filtered', companyId],
    queryFn: async () => {
      console.log('[useAvailableFunnelsFiltered] 🔍 Buscando funis ativos para empresa:', companyId);

      // 1. Buscar TODOS os funis globais ativos
      const { data: globalFunnels, error: globalError } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('is_global', true)
        .eq('is_active', true)
        .order('name');

      if (globalError) throw globalError;

      // Se não tem empresa, retornar apenas globais
      if (!companyId) {
        return (globalFunnels || []) as Funnel[];
      }

      // 2. Buscar scope_sets da empresa
      const { data: scopeSetMembers } = await supabase
        .from('core_hub_scope_set_members')
        .select('scope_set_id')
        .eq('company_id', companyId);

      const scopeSetIds = (scopeSetMembers || []).map(m => m.scope_set_id);

      // 3. Buscar funis da empresa
      let companyFunnels: Funnel[] = [];
      if (scopeSetIds.length > 0) {
        const { data: scopedFunnels } = await supabase
          .from('mod_comercial_crm_funnels')
          .select('*')
          .in('scope_set_id', scopeSetIds)
          .eq('is_active', true)
          .order('name');

        companyFunnels = (scopedFunnels || []) as Funnel[];
      }

      // 4. Combinar e remover duplicatas
      const allFunnels = [...(globalFunnels || []), ...companyFunnels];
      const uniqueFunnels = Array.from(
        new Map(allFunnels.map(f => [f.id, f])).values()
      );

      console.log('[useAvailableFunnelsFiltered] ✅ Funis disponíveis:', uniqueFunnels.length);

      return uniqueFunnels as Funnel[];
    },
    enabled: true,
  });
};














