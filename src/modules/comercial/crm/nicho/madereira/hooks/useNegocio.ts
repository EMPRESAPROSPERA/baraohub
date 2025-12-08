import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Negocio } from './useNegocios';

export const useNegocio = (dealId: string) => {
  return useQuery({
    queryKey: ['negocio', dealId],
    queryFn: async () => {
      if (!dealId) return null;

      const { data, error } = await supabase
        .from('mod_comercial_crm_negocios')
        .select(`
          *,
          assigned_user:core_profiles!mod_comercial_crm_negocios_assigned_to_fkey (
            id,
            first_name,
            last_name,
            email
          ),
          companies:companies!mod_comercial_crm_negocios_company_id_fkey (
            id,
            name,
            email,
            phone,
            document
          )
        `)
        .eq('id', dealId)
        .single();

      if (error) {
        console.error('[useNegocio] Erro ao buscar negócio:', error);
        throw error;
      }

      return data as Negocio;
    },
    enabled: !!dealId,
  });
};

