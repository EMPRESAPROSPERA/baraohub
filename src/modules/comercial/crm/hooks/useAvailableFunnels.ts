import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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
}

export const useAvailableFunnels = () => {
  return useQuery({
    queryKey: ['available-funnels'],
    queryFn: async () => {
      console.log('[useAvailableFunnels] 🔍 Buscando funis...');
      
      // ✅ CORRIGIDO: Tabela correta é 'sales_funnels', não 'funnels'
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnels')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('[useAvailableFunnels] ❌ Erro:', error);
        throw error;
      }
      
      console.log('[useAvailableFunnels] ✅ Funis encontrados:', data?.length || 0);
      console.log('[useAvailableFunnels] 📊 Dados:', data);
      return data as AvailableFunnel[];
    },
  });
};
