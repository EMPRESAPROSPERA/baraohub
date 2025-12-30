import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth } from 'date-fns';

interface SalesMetrics {
  averageMC: number;
  averageTicket: number;
  totalSales: number;
  salesCount: number;
}

export const useSalesMetrics = (companyId: string) => {
  return useQuery({
    queryKey: ['sales_metrics', companyId],
    queryFn: async (): Promise<SalesMetrics> => {
      console.log('[useSalesMetrics] 🔍 Buscando métricas de vendas para company:', companyId);
      const monthStart = startOfMonth(new Date()).toISOString();

      // Buscar orçamentos ganhos do mês atual
      const { data: wonQuotes, error } = await supabase
        .from('mod_comercial_orcamentos_propostas')
        .select(`
          id,
          total,
          mod_comercial_orcamentos_itens (
            calc_snapshot
          )
        `)
        .eq('hub_company_id', companyId)
        .eq('status', 'won')
        .gte('updated_at', monthStart);

      if (error) {
        console.error('[useSalesMetrics] ❌ Erro ao buscar quotes:', error);
        throw error;
      }

      console.log('[useSalesMetrics] 📊 Orçamentos ganhos encontrados:', wonQuotes?.length || 0);

      if (!wonQuotes || wonQuotes.length === 0) {
        // Se não houver orçamentos ganhos no mês, tentar buscar do financeiro (aceita 'receita'/'in' e 'efetivado'/'pago')
        const { data: cashEntries } = await supabase
          .from('mod_financeiro_lancamentos_caixa')
          .select('amount')
          .eq('hub_company_id', companyId)
          .in('type', ['receita', 'in'])
          .in('status', ['efetivado', 'pago'])
          .gte('date', monthStart);

        console.log('[useSalesMetrics] 💰 Receitas encontradas no financeiro:', cashEntries?.length || 0);

        if (cashEntries && cashEntries.length > 0) {
          const totalRevenue = cashEntries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
          const avgTicket = totalRevenue / cashEntries.length;

          return {
            averageMC: 25, // Padrão conservador se não houver dados
            averageTicket: avgTicket,
            totalSales: totalRevenue,
            salesCount: cashEntries.length
          };
        }

        // Valores padrão se não houver nenhum dado
        return {
          averageMC: 25,
          averageTicket: 1000,
          totalSales: 0,
          salesCount: 0
        };
      }

      // Calcular métricas a partir dos orçamentos ganhos
      let totalRevenue = 0;
      let totalMCPercent = 0;
      let itemsWithMC = 0;

      wonQuotes.forEach((quote) => {
        totalRevenue += quote.total || 0;

        // Extrair MC% dos snapshots dos itens
        quote.mod_comercial_orcamentos_itens?.forEach((item: any) => {
          if (item.calc_snapshot?.mc_percent) {
            totalMCPercent += parseFloat(item.calc_snapshot.mc_percent);
            itemsWithMC++;
          }
        });
      });

      const averageMC = itemsWithMC > 0 ? totalMCPercent / itemsWithMC : 25;
      const averageTicket = wonQuotes.length > 0 ? totalRevenue / wonQuotes.length : 1000;

      return {
        averageMC: Math.round(averageMC * 10) / 10, // Arredondar para 1 casa decimal
        averageTicket: Math.round(averageTicket * 100) / 100,
        totalSales: totalRevenue,
        salesCount: wonQuotes.length
      };
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // Cache por 5 minutos
  });
};
