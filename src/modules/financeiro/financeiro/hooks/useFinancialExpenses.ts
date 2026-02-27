import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { endOfMonth, startOfMonth } from 'date-fns';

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

import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

export const useFinancialExpenses = (companyId: string): FinancialExpensesResult => {
  // Sincronização em tempo real para despesas financeiras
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

      // Buscar despesas do mês atual (aceita 'despesa' ou 'out')
      const { data: entries, error: entriesError } = await supabase
        .from('vw_mod_finance_transactions')
        .select(`
          *,
          chart_of_accounts:chart_account_id (
            category,
            name
          )
        `)
        .eq('hub_company_id', companyId)
        .in('type', ['despesa', 'out'])
        .gte('date', startDate)
        .lte('date', endDate);

      if (entriesError) {
        console.error('[useFinancialExpenses] ❌ Erro:', entriesError);
        throw entriesError;
      }

      console.log('[useFinancialExpenses] ✅ Despesas encontradas:', entries?.length || 0);

      // Agrupar por categoria
      const byCategory: { [key: string]: number } = {};
      let total = 0;

      entries?.forEach((entry) => {
        const categoryName = entry.chart_of_accounts?.name || 'Outras Despesas';
        const amount = entry.amount || 0;
        
        byCategory[categoryName] = (byCategory[categoryName] || 0) + amount;
        total += amount;
      });

      // Converter para array
      const categoriesArray = Object.entries(byCategory).map(([category, amount]) => ({
        category,
        amount
      }));

      return {
        totalMonthly: total,
        byCategory: categoriesArray
      };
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
