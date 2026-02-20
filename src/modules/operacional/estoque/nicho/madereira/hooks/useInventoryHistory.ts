
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface InventoryHistoryCycle {
  id: string;
  opened_at: string;
  closed_at: string;
  status: 'closed'; // We only fetch closed ones
  notes?: string;
  // We might add metrics later or fetch them separately
}

export const useInventoryHistory = (companyId: string) => {
  return useQuery({
    queryKey: ['inventory-history', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_cycles')
        .select('*')
        .eq('company_id', companyId)
        .eq('status', 'closed')
        .order('closed_at', { ascending: false });

      if (error) throw error;
      return data as InventoryHistoryCycle[];
    }
  });
};
