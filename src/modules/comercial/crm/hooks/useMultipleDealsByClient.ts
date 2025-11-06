
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useMultipleDealsByClient = (clientName?: string, clientPhone?: string) => {
  return useQuery({
    queryKey: ['multiple-deals-by-client', clientName, clientPhone],
    queryFn: async () => {
      if (!clientName && !clientPhone) return [];

      let query = supabase
        .from('mod_comercial_crm_negocios')
        .select(`
          *,
          companies (id, name, email, phone),
          profiles (id, first_name, last_name),
          funnels (id, name, color)
        `)
        .order('created_at', { ascending: false });

      if (clientName) {
        query = query.eq('companies.name', clientName);
      } else if (clientPhone) {
        query = query.eq('companies.phone', clientPhone);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data || [];
    },
    enabled: !!(clientName || clientPhone),
  });
};
