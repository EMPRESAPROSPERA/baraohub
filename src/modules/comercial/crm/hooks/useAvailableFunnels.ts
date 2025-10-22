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
      const { data, error } = await supabase
        .from('funnels')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data as AvailableFunnel[];
    },
  });
};
