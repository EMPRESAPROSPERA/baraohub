import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook para buscar as empresas vinculadas a um funil
 */
export const useFunnelCompanies = (funnelId: string) => {
  return useQuery({
    queryKey: ['funnel-companies', funnelId],
    queryFn: async () => {
      if (!funnelId) return [];

      // 1. Buscar o funil e seu scope_set_id
      const { data: funnel } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('scope_set_id, is_global')
        .eq('id', funnelId)
        .single();

      // Se for global ou não tiver scope_set, retornar vazio
      if (!funnel || funnel.is_global || !funnel.scope_set_id) {
        return [];
      }

      // 2. Buscar empresas do scope_set
      const { data: members, error } = await supabase
        .from('core_hub_scope_set_members')
        .select(`
          company_id,
          company:core_hub_companies (
            id,
            trade_name,
            legal_name,
            code
          )
        `)
        .eq('scope_set_id', funnel.scope_set_id);

      if (error) throw error;

      // 3. Retornar lista de IDs de empresas
      return (members || [])
        .filter(m => m.company_id)
        .map(m => m.company_id as string);
    },
    enabled: !!funnelId
  });
};














