import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth } from 'date-fns';
import { TABLES } from "@/core/utils/supabase-tables";

interface SalesMetrics {
  averageMC: number;
  averageTicket: number;
  totalSales: number;
  salesCount: number;
}

import { useRealtimeSync } from '@/core/hooks/useRealtimeSync';

export const useSalesMetrics = (companyId: string) => {
  // Sync em tempo real para orçamentos ganhos
  useRealtimeSync({
    schema: 'mod_crm',
    table: TABLES.QUOTES,
    queryKey: ['sales_metrics', companyId],
    filter: `hub_company_id=eq.${companyId}`,
    enabled: !!companyId
  });

  // Sync em tempo real para transações financeiras (fallback)
  useRealtimeSync({
    schema: 'mod_finance',
    table: 'transactions',
    queryKey: ['sales_metrics', companyId],
    filter: `hub_company_id=eq.${companyId}`,
    enabled: !!companyId
  });

  return useQuery({
    queryKey: ['sales_metrics', companyId],
    queryFn: async (): Promise<SalesMetrics> => {
      console.log('[useSalesMetrics] 🔍 Buscando métricas de vendas para company:', companyId);
      const monthStart = startOfMonth(new Date()).toISOString();

      // Buscar orçamentos ganhos do mês atual
      const { data: wonQuotes, error } = await supabase
        .schema('mod_crm')
        .from(TABLES.QUOTES)
          .select(`
          id,
          amount_total,
          quote_items (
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
          .schema('mod_finance')
          .from('vw_mod_finance_transactions')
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
        totalRevenue += quote.amount_total || 0;

        // Extrair MC% dos snapshots dos itens
        quote.quote_items?.forEach((item: unknown) => {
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
