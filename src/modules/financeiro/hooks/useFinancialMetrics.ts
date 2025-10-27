
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { startOfMonth, endOfMonth, format } from 'date-fns';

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
  endDate?: Date
) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['financial-metrics', user?.id, startDate, endDate],
    queryFn: async (): Promise<FinancialMetrics> => {
      if (!user) throw new Error('User not authenticated');

      const start = startDate || startOfMonth(new Date());
      const end = endDate || endOfMonth(new Date());

      // Buscar transações no período
      const { data: transactions, error: transactionsError } = await supabase
        .from('financial_transactions')
        .select(`
          *,
          financial_categories (name, type)
        `)
        .eq('user_id', user.id)
        .gte('date', format(start, 'yyyy-MM-dd'))
        .lte('date', format(end, 'yyyy-MM-dd'))
        .range(0, 9999); // Garantir que puxe até 10.000 registros

      if (transactionsError) throw transactionsError;
      
      console.log(`📊 Financial Metrics - Transações: ${transactions?.length || 0} registros`);


      // Buscar negócios ganhos no período
      const { data: negociosGanhos, error: negociosError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select('id, value, actual_close_date')
        .or(`created_by.eq.${user.id},assigned_to.eq.${user.id}`)
        .eq('stage', 'won')
        .gte('actual_close_date', format(start, 'yyyy-MM-dd'))
        .lte('actual_close_date', format(end, 'yyyy-MM-dd'))
        .range(0, 9999); // Garantir que puxe até 10.000 registros

      if (negociosError) throw negociosError;
      
      console.log(`📊 Financial Metrics - Negócios Ganhos: ${negociosGanhos?.length || 0} registros`);

      // Calcular métricas básicas
      const transacoesReceita = transactions?.filter(t => t.type === 'receita') || [];
      const transacoesDespesa = transactions?.filter(t => t.type === 'despesa') || [];

      const totalReceita = transacoesReceita.reduce((sum, t) => sum + (Number(t.value) || 0), 0);
      const totalDespesa = transacoesDespesa.reduce((sum, t) => sum + (Number(t.value) || 0), 0);

      // Calcular por categoria
      const categorias = new Map<string, { receita: number; despesa: number }>();
      
      transactions?.forEach(transaction => {
        const categoriaNome = transaction.financial_categories?.name || 'Sem categoria';
        const current = categorias.get(categoriaNome) || { receita: 0, despesa: 0 };
        
        if (transaction.type === 'receita') {
          current.receita += Number(transaction.value) || 0;
        } else {
          current.despesa += Number(transaction.value) || 0;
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
          .filter(t => t.date.startsWith(mesStr))
          .reduce((sum, t) => sum + (Number(t.value) || 0), 0);
        
        const despesaMes = transacoesDespesa
          .filter(t => t.date.startsWith(mesStr))
          .reduce((sum, t) => sum + (Number(t.value) || 0), 0);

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
      const valorTotalNegociosGanhos = negociosGanhos?.reduce((sum, n) => sum + (Number(n.value) || 0), 0) || 0;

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
