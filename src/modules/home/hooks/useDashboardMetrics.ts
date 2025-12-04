
import { useQuery } from '@tanstack/react-query';
import { useEnhancedDashboardMetrics } from './useEnhancedDashboardMetrics';

export const useDashboardMetrics = (companyId?: string | null) => {
  console.log('[useDashboardMetrics] 🎯 Hook chamado com companyId:', companyId);
  
  // Reutilizar dados do hook otimizado para evitar queries duplicadas
  const { data: enhancedMetrics, isLoading, error } = useEnhancedDashboardMetrics(companyId);
  
  console.log('[useDashboardMetrics] 📊 Enhanced metrics:', {
    hasData: !!enhancedMetrics,
    isLoading,
    hasError: !!error
  });

  return useQuery({
    queryKey: ['dashboard-metrics-derived', enhancedMetrics],
    queryFn: async () => {
      if (!enhancedMetrics) {
        return {
          totalNegocios: 0,
          negociosWon: 0,
          negociosLost: 0,
          activeNegocios: 0,
          totalRevenue: 0,
          expectedRevenue: 0,
          conversionRate: 0,
          totalConversations: 0,
          activeConversations: 0,
          monthlyRevenue: 0,
          monthlyExpenses: 0,
          profit: 0,
          avgDealValue: 0,
          dealsByStage: {
            lead: 0,
            qualified: 0,
            proposal: 0,
            negotiation: 0,
            won: 0,
            lost: 0,
          },
          activeFunnels: 0,
          totalFunnels: 0,
          totalDeals: 0,
          totalCompanies: 0,
          recentActivity: []
        };
      }

      // Transformar dados do enhanced para o formato esperado
      const totalClosed = enhancedMetrics.dealsWon + enhancedMetrics.dealsLost;
      const conversionRate = totalClosed > 0 ? (enhancedMetrics.dealsWon / totalClosed) * 100 : 0;

      return {
        totalNegocios: enhancedMetrics.totalDeals,
        negociosWon: enhancedMetrics.dealsWon,
        negociosLost: enhancedMetrics.dealsLost,
        activeNegocios: enhancedMetrics.totalDeals - enhancedMetrics.dealsWon - enhancedMetrics.dealsLost,
        totalRevenue: enhancedMetrics.receita12Meses,
        expectedRevenue: enhancedMetrics.valorPipeline,
        conversionRate,
        totalConversations: 0, // Será calculado posteriormente se necessário
        activeConversations: 0,
        monthlyRevenue: enhancedMetrics.receitaMesAtual,
        monthlyExpenses: enhancedMetrics.despesaMesAtual,
        profit: enhancedMetrics.saldoMesAtual,
        avgDealValue: enhancedMetrics.ticketMedio,
        dealsByStage: {
          lead: Math.floor(enhancedMetrics.totalDeals * 0.3), // Aproximação baseada no pipeline
          qualified: Math.floor(enhancedMetrics.totalDeals * 0.2),
          proposal: Math.floor(enhancedMetrics.totalDeals * 0.2),
          negotiation: Math.floor(enhancedMetrics.totalDeals * 0.1),
          won: enhancedMetrics.dealsWon,
          lost: enhancedMetrics.dealsLost,
        },
        activeFunnels: 1, // Valor padrão
        totalFunnels: 1,
        totalDeals: enhancedMetrics.totalDeals,
        totalCompanies: 0, // Será calculado posteriormente se necessário
        recentActivity: []
      };
    },
    enabled: !!enhancedMetrics || !isLoading,
    staleTime: 1000 * 60 * 10, // 10 minutos de cache
    gcTime: 1000 * 60 * 30, // 30 minutos em cache
  });
};
