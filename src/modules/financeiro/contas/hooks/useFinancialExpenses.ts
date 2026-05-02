import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { endOfMonth, startOfMonth } from 'date-fns';
import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

interface ExpenseByCategory {
  category: string;
  amount: number;
}

interface FinancialExpensesResult {
  totalMonthly: number;
  byCategory: ExpenseByCategory[];
  isLoading: boolean;
  error: Error | null;
}

export const useFinancialExpenses = (companyId: string): FinancialExpensesResult => {
  useRealtimeSync({
    schema: 'mod_finance',
    table: 'transactions',
    queryKey: ['financial_expenses', companyId],
    filter: `hub_company_id=eq.${companyId}`,
    enabled: !!companyId
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['financial_expenses', companyId],
    queryFn: async () => {
      console.log('[useFinancialExpenses] 🔍 Buscando despesas para company:', companyId);
      const now = new Date();
      const startDate = startOfMonth(now).toISOString();
      const endDate = endOfMonth(now).toISOString();

      // Flat select — vw_mod_finance_transactions não expõe FK para PostgREST nested join
      const { data: entries, error: entriesError } = await supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .eq('hub_company_id', companyId)
        .in('type', ['despesa', 'out'])
        .gte('date', startDate)
        .lte('date', endDate);

      if (entriesError) {
        console.error('[useFinancialExpenses] ❌ Erro:', entriesError);
        throw entriesError;
      }

      // Lookup de categorias (chart_of_accounts) via view dedicada
      const chartIds = Array.from(
        new Set((entries ?? []).map((e: any) => e.chart_account_id).filter(Boolean))
      );

      const chartNameById = new Map<string, string>();
      if (chartIds.length > 0) {
        const { data: charts } = await supabase
          .from('vw_mod_finance_chart_of_accounts')
          .select('id, name')
          .in('id', chartIds);
        (charts ?? []).forEach((c: any) => chartNameById.set(c.id, c.name));
      }

      const byCategory: { [key: string]: number } = {};
      let total = 0;

      entries?.forEach((entry: any) => {
        const categoryName =
          (entry.chart_account_id && chartNameById.get(entry.chart_account_id)) ||
          'Outras Despesas';
        const amount = Number(entry.amount) || 0;
        byCategory[categoryName] = (byCategory[categoryName] || 0) + amount;
        total += amount;
      });

      const categoriesArray = Object.entries(byCategory).map(([category, amount]) => ({
        category,
        amount
      }));

      console.log('[useFinancialExpenses] ✅ Despesas:', entries?.length || 0, 'total:', total);

      return { totalMonthly: total, byCategory: categoriesArray };
    },
    enabled: !!companyId
  });

  return {
    totalMonthly: data?.totalMonthly || 0,
    byCategory: data?.byCategory || [],
    isLoading,
    error: error as Error | null
  };
};
