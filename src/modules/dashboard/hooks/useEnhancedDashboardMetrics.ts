
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface EnhancedDashboardMetrics {
  // Métricas financeiras
  receitaMesAtual: number;
  despesaMesAtual: number;
  saldoMesAtual: number;
  receitaMesAnterior: number;
  despesaMesAnterior: number;
  receita12Meses: number;
  despesa12Meses: number;
  
  // Métricas comerciais
  totalDeals: number;
  dealsWon: number;
  dealsLost: number;
  valorPipeline: number;
  ticketMedio: number;
  conversionRate: number;
  
  // Métricas de CRM
  totalFunnels: number;
  totalFunnelStages: number;
  
  // Métricas de marketing
  totalCampaigns: number;
  totalLeads: number;
  custoLeadMedio: number;
  roiMedio: number;
  
  // Tendências (crescimento vs mês anterior)
  crescimentoReceita: number;
  crescimentoDespesa: number;
  crescimentoDeals: number;
}

export const useEnhancedDashboardMetrics = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['enhanced-dashboard-metrics', user?.id],
    queryFn: async (): Promise<EnhancedDashboardMetrics> => {
      if (!user) throw new Error('User not authenticated');

      // Buscar transações financeiras
      const { data: transactions, error: finError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('user_id', user.id);

      if (finError) throw finError;

      // Buscar negócios (query simplificada sem joins problemáticos)
      const { data: negocios, error: negociosError } = await supabase
        .from('negocios')
        .select('id, value, stage, created_at')
        .eq('created_by', user.id);

      if (negociosError) {
        console.warn('Erro ao buscar negócios:', negociosError);
        // Continua com array vazio ao invés de falhar
      }

      // Buscar funis ativos (incluindo funis corporativos para vendedores)
      const { data: userProfile } = await supabase
        .from('core_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      // Buscar apenas funis corporativos
      let funnelsQuery = supabase.from('funnels').select('id, type').eq('is_active', true).eq('type', 'corporate');

      const { data: funnels, error: funnelsError } = await funnelsQuery;

      if (funnelsError) {
        console.warn('Erro ao buscar funis:', funnelsError);
      }

      // Buscar etapas dos funis
      const { data: funnelStages, error: stagesError } = await supabase
        .from('funnel_stages')
        .select('id')
        .eq('is_active', true)
        .in('funnel_id', funnels?.map(f => f.id) || []);

      if (stagesError) {
        console.warn('Erro ao buscar etapas:', stagesError);
      }

      // Buscar campanhas de marketing (query simplificada)
      const { data: campaigns, error: campaignsError } = await supabase
        .from('marketing_campaigns')
        .select('id, investment, actual_cost, actual_leads')
        .eq('user_id', user.id);

      if (campaignsError) {
        console.warn('Erro ao buscar campanhas:', campaignsError);
      }

      // Buscar leads das campanhas separadamente para evitar joins complexos
      const { data: campaignLeads } = await supabase
        .from('campaign_leads')
        .select('campaign_id, conversion_value')
        .in('campaign_id', campaigns?.map(c => c.id) || []);

      // Calcular métricas comerciais
      const allNegocios = negocios || [];
      const wonNegocios = allNegocios.filter(d => d.stage === 'won');
      const lostNegocios = allNegocios.filter(d => d.stage === 'lost');
      const pipelineNegocios = allNegocios.filter(d => 
        ['qualified', 'proposal', 'negotiation'].includes(d.stage || '')
      );

      const valorPipeline = pipelineNegocios.reduce((sum, negocio) => 
        sum + (Number(negocio.value) || 0), 0
      );
      
      const ticketMedio = wonNegocios.length > 0 
        ? wonNegocios.reduce((sum, negocio) => sum + (Number(negocio.value) || 0), 0) / wonNegocios.length
        : 0;

      const totalClosed = wonNegocios.length + lostNegocios.length;
      const conversionRate = totalClosed > 0 ? (wonNegocios.length / totalClosed) * 100 : 0;

      // Calcular métricas de marketing
      const allCampaigns = campaigns || [];
      const totalLeads = allCampaigns.reduce((sum, campaign) => 
        sum + (campaign.actual_leads || 0), 0
      );
      
      const totalInvestment = allCampaigns.reduce((sum, campaign) => 
        sum + (Number(campaign.investment) || 0), 0
      );
      
      const totalRevenue = (campaignLeads || []).reduce((sum, lead) => 
        sum + (Number(lead.conversion_value) || 0), 0
      );

      const custoLeadMedio = totalLeads > 0 ? totalInvestment / totalLeads : 0;
      const roiMedio = totalInvestment > 0 
        ? ((totalRevenue - totalInvestment) / totalInvestment) * 100 
        : 0;

      // Calcular métricas financeiras baseadas nas transações
      const allTransactions = transactions || [];
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1;
      const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;

      // Receitas do mês atual
      const receitaMesAtual = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'receita' && 
                 transactionDate.getMonth() + 1 === currentMonth && 
                 transactionDate.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Despesas do mês atual
      const despesaMesAtual = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'despesa' && 
                 transactionDate.getMonth() + 1 === currentMonth && 
                 transactionDate.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Receitas do mês anterior
      const receitaMesAnterior = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'receita' && 
                 transactionDate.getMonth() + 1 === lastMonth && 
                 transactionDate.getFullYear() === lastMonthYear;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Despesas do mês anterior
      const despesaMesAnterior = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'despesa' && 
                 transactionDate.getMonth() + 1 === lastMonth && 
                 transactionDate.getFullYear() === lastMonthYear;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Receitas dos últimos 12 meses
      const receita12Meses = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          const twelveMonthsAgo = new Date();
          twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
          return t.type === 'receita' && transactionDate >= twelveMonthsAgo;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Despesas dos últimos 12 meses
      const despesa12Meses = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          const twelveMonthsAgo = new Date();
          twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
          return t.type === 'despesa' && transactionDate >= twelveMonthsAgo;
        })
        .reduce((sum, t) => sum + Number(t.value), 0);

      // Calcular crescimentos
      const crescimentoReceita = receitaMesAnterior > 0 
        ? ((receitaMesAtual - receitaMesAnterior) / receitaMesAnterior) * 100 
        : 0;
      
      const crescimentoDespesa = despesaMesAnterior > 0 
        ? ((despesaMesAtual - despesaMesAnterior) / despesaMesAnterior) * 100 
        : 0;

      return {
        // Financeiro
        receitaMesAtual,
        despesaMesAtual,
        saldoMesAtual: receitaMesAtual - despesaMesAtual,
        receitaMesAnterior,
        despesaMesAnterior,
        receita12Meses,
        despesa12Meses,
        
        // Comercial
        totalDeals: allNegocios.length,
        dealsWon: wonNegocios.length,
        dealsLost: lostNegocios.length,
        valorPipeline,
        ticketMedio,
        conversionRate,
        
        // CRM
        totalFunnels: (funnels || []).length,
        totalFunnelStages: (funnelStages || []).length,
        
        // Marketing
        totalCampaigns: allCampaigns.length,
        totalLeads,
        custoLeadMedio,
        roiMedio,
        
        // Tendências
        crescimentoReceita,
        crescimentoDespesa,
        crescimentoDeals: 0, // Placeholder - seria necessário dados históricos
      };
    },
    staleTime: 1000 * 60 * 10, // 10 minutos de cache otimizado
    gcTime: 1000 * 60 * 30, // 30 minutos em cache
    enabled: !!user,
    retry: 3, // Tentar 3 vezes em caso de erro
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Backoff exponencial
  });
};
