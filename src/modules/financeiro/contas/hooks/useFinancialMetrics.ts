
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { endOfMonth, format, startOfMonth } from 'date-fns';

export interface FinancialMetrics {
  totalReceita: number;
  totalDespesa: number;
  saldo: number;
  transacoesPorCategoria: {
    categoria: string;
    receita: number;
    despesa: number;
    saldo: number;
  }[];
  receitaPorMes: {
    mes: string;
    valor: number;
  }[];
  despesaPorMes: {
    mes: string;
    valor: number;
  }[];
  negociosGanhos: number;
  valorTotalNegociosGanhos: number;
}

export const useFinancialMetrics = (
  startDate?: Date,
  endDate?: Date,
  companyId?: string | null
) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['financial-metrics', user?.id, companyId, startDate, endDate],
    queryFn: async (): Promise<FinancialMetrics> => {
      if (!user) throw new Error('User not authenticated');

      const start = startDate || startOfMonth(new Date());
      const end = endDate || endOfMonth(new Date());

      // Use companyId if provided, otherwise try to get from user metadata/context if available
      // For now, if no companyId, we might query nothing or error unless we assume single tenant context?
      // Since this is a refactor, best to rely on passed companyId.
      
      let transactionsQuery = supabase
        .from('vw_mod_finance_transactions') // Public View/Table
        .select(`
          *,
          chart_of_accounts (name, type)
        `)
        .gte('date', format(start, 'yyyy-MM-dd'))
        .lte('date', format(end, 'yyyy-MM-dd'));

      if (companyId) {
        transactionsQuery = transactionsQuery.eq('hub_company_id', companyId);
      } else {
        // Fallback for user view if companyId not provided
        transactionsQuery = transactionsQuery.eq('user_id', user.id);
      }

      const { data: transactions, error: transactionsError } = await transactionsQuery.range(0, 9999);

      if (transactionsError) throw transactionsError;
      
      console.log(`📊 Financial Metrics - Transações: ${transactions?.length || 0} registros`);


      // Buscar negócios ganhos no período (mod_crm.quotes)
      let quotesQuery = supabase
        // .schema('mod_crm') - REMOVED
        .from('vw_mod_crm_quotes')
        .select('id, amount_total, sale_date, status')
        .eq('status', 'won') // Or applicable won status
        .gte('sale_date', format(start, 'yyyy-MM-dd'))
        .lte('sale_date', format(end, 'yyyy-MM-dd'));

      if (companyId) {
        quotesQuery = quotesQuery.eq('hub_company_id', companyId);
      } else {
        quotesQuery = quotesQuery.or(`created_by.eq.${user.id},assigned_to.eq.${user.id}`);
      }

      const { data: negociosGanhos, error: negociosError } = await quotesQuery.range(0, 9999);

      if (negociosError) throw negociosError;
      
      console.log(`📊 Financial Metrics - Negócios Ganhos: ${negociosGanhos?.length || 0} registros`);

      // Calcular métricas básicas
      const transacoesReceita = transactions?.filter(t => t.type === 'receita' || t.type === 'in') || [];
      const transacoesDespesa = transactions?.filter(t => t.type === 'despesa' || t.type === 'out') || [];

      // Mapeando value -> amount
      const totalReceita = transacoesReceita.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
      const totalDespesa = transacoesDespesa.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

      // Calcular por categoria
      const categorias = new Map<string, { receita: number; despesa: number }>();
      
      transactions?.forEach(transaction => {
        // Mapeando financial_categories -> chart_of_accounts
        // @ts-ignore - TS might not know join structure yet
        const categoriaNome = transaction.chart_of_accounts?.name || 'Sem categoria';
        const current = categorias.get(categoriaNome) || { receita: 0, despesa: 0 };
        
        const valor = Number(transaction.amount) || 0;

        if (transaction.type === 'receita' || transaction.type === 'in') {
          current.receita += valor;
        } else {
          current.despesa += valor;
        }
        
        categorias.set(categoriaNome, current);
      });

      const transacoesPorCategoria = Array.from(categorias.entries()).map(([categoria, valores]) => ({
        categoria,
        receita: valores.receita,
        despesa: valores.despesa,
        saldo: valores.receita - valores.despesa,
      }));

      // Calcular por mês (últimos 12 meses)
      const receitaPorMes: { mes: string; valor: number }[] = [];
      const despesaPorMes: { mes: string; valor: number }[] = [];

      for (let i = 11; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const mesStr = format(date, 'yyyy-MM');
        
        const receitaMes = transacoesReceita
          .filter(t => t.date && t.date.startsWith(mesStr))
          .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        
        const despesaMes = transacoesDespesa
          .filter(t => t.date && t.date.startsWith(mesStr))
          .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

        receitaPorMes.push({
          mes: format(date, 'MMM yyyy'),
          valor: receitaMes,
        });

        despesaPorMes.push({
          mes: format(date, 'MMM yyyy'),
          valor: despesaMes,
        });
      }

      // Métricas de negócios
      // value -> amount_total
      const valorTotalNegociosGanhos = negociosGanhos?.reduce((sum, n) => sum + (Number(n.amount_total) || 0), 0) || 0;

      return {
        totalReceita,
        totalDespesa,
        saldo: totalReceita - totalDespesa,
        transacoesPorCategoria,
        receitaPorMes,
        despesaPorMes,
        negociosGanhos: negociosGanhos?.length || 0,
        valorTotalNegociosGanhos,
      };
    },
    staleTime: 1000 * 60 * 5, // 5 minutos
    enabled: !!user,
  });
};
