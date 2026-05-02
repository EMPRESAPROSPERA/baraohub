import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

/**
 * Returns the YYYY-MM string of the most recent transaction date
 * for the given company. Falls back to the current month when there
 * is no data, so the dashboard never opens on an empty period silently.
 */
export const useLastTransactionMonth = (companyId?: string | null) => {
  return useQuery({
    queryKey: ['finance-last-transaction-month', companyId],
    queryFn: async (): Promise<string> => {
      const fallback = format(new Date(), 'yyyy-MM');
      if (!companyId) return fallback;

      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .select('date')
        .eq('hub_company_id', companyId)
        .order('date', { ascending: false })
        .limit(1);

      if (error || !data || data.length === 0 || !data[0]?.date) return fallback;

      // `date` is a YYYY-MM-DD string from the view
      return String(data[0].date).slice(0, 7);
    },
    staleTime: 1000 * 60 * 5,
    enabled: !!companyId,
  });
};
