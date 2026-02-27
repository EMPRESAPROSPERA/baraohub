/**
 * Hook para métricas financeiras - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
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
  endDate?: Date
) => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['financial-metrics', companyId, user?.id, startDate, endDate],
    queryFn: async (): Promise<FinancialMetrics> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const start = startDate || startOfMonth(new Date());
      const end = endDate || endOfMonth(new Date());

      // Buscar transações no período
      const { data: transactions, error: transactionsError } = await supabase
        .from('financial_transactions')
        .select(`
          *,
          financial_categories (name, type)
        `)
        .eq('hub_company_id', companyId)
        .gte('date', format(start, 'yyyy-MM-dd'))
        .lte('date', format(end, 'yyyy-MM-dd'))
        .range(0, 9999);

      if (transactionsError) throw transactionsError;

      // Buscar negócios ganhos no período
      const { data: negociosGanhos, error: negociosError } = await supabase
        .from('negocios')
        .select('id, value, actual_close_date')
        .eq('hub_company_id', companyId)
        .eq('stage', 'won')
        .gte('actual_close_date', format(start, 'yyyy-MM-dd'))
        .lte('actual_close_date', format(end, 'yyyy-MM-dd'))
        .range(0, 9999);

      if (negociosError) throw negociosError;

      // Calcular métricas básicas
      const transacoesReceita = transactions?.filter(t => t.type === 'entrada') || [];
      const transacoesDespesa = transactions?.filter(t => t.type === 'saida') || [];

      const totalReceita = transacoesReceita.reduce((sum, t) => sum + (Number(t.value) || 0), 0);
      const totalDespesa = transacoesDespesa.reduce((sum, t) => sum + (Number(t.value) || 0), 0);

      // Calcular por categoria
      const categorias = new Map<string, { receita: number; despesa: number }>();
      
      transactions?.forEach(transaction => {
        const categoriaNome = transaction.financial_categories?.name || 'Sem categoria';
        const current = categorias.get(categoriaNome) || { receita: 0, despesa: 0 };
        
        if (transaction.type === 'entrada') {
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
    enabled: !!user && !!companyId,
  });
};

