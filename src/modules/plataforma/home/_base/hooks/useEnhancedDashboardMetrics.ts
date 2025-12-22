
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

export const useEnhancedDashboardMetrics = (companyId?: string | null) => {
  const { user } = useAuth();

  console.log('[useEnhancedDashboardMetrics] 🔧 Hook chamado:', {
    hasUser: !!user,
    companyId: companyId || 'TODAS'
  });

  return useQuery({
    queryKey: ['enhanced-dashboard-metrics', user?.id, companyId],
    queryFn: async (): Promise<EnhancedDashboardMetrics> => {
      if (!user) throw new Error('User not authenticated');
      
      console.log('[useEnhancedDashboardMetrics] 🔍 Buscando métricas para companyId:', companyId || 'TODAS');

      // Buscar transações financeiras (TABELA REAL: cash_entries)
      let transactionsQuery = supabase
        .from('mod_financeiro_lancamentos_caixa')
        .select('id, amount, type, date, account, hub_company_id');
      
      if (companyId) {
        transactionsQuery = transactionsQuery.eq('hub_company_id', companyId);
      }
      
      const { data: transactions, error: finError } = await transactionsQuery;

      if (finError) {
        console.error('[Dashboard] ❌ Erro ao buscar cash_entries:', finError);
        // Continua com array vazio
      }

      console.log('[Dashboard] 💰 Transações carregadas:', transactions?.length || 0);

      // Buscar vendas/orçamentos (TABELA REAL: quotes)
      let quotesQuery = supabase
        .from('mod_comercial_orcamentos')
        .select('id, total_value, status, created_at, hub_company_id, sale_date');
      
      if (companyId) {
        quotesQuery = quotesQuery.eq('hub_company_id', companyId);
      }
      
      const { data: quotes, error: quotesError } = await quotesQuery;

      if (quotesError) {
        console.error('[Dashboard] ❌ Erro ao buscar quotes:', quotesError);
      }

      console.log('[Dashboard] 📊 Orçamentos carregados:', quotes?.length || 0);

      // Buscar funis (TABELA REAL: sales_funnels)
      let funnelsQuery = supabase
        .from('mod_comercial_crm_funnels')
        .select('id, name, stages, is_active, company_id');
      
      if (companyId) {
        funnelsQuery = funnelsQuery.eq('hub_company_id', companyId);
      }

      const { data: funnels, error: funnelsError } = await funnelsQuery.eq('is_active', true);

      if (funnelsError) {
        console.error('[Dashboard] ❌ Erro ao buscar funis:', funnelsError);
      }

      console.log('[Dashboard] 🎯 Funis carregados:', funnels?.length || 0);

      // Contar etapas (stages é JSONB)
      const totalFunnelStages = (funnels || []).reduce((sum, funnel) => {
        const stages = funnel.stages as any[];
        return sum + (Array.isArray(stages) ? stages.length : 0);
      }, 0);

      // Buscar campanhas de marketing (query simplificada)
      let campaignsQuery = supabase
        .from('mod_marketing_campanhas')
        .select('id, budget, spent, conversions, company_id')
        .eq('user_id', user.id);
      
      if (companyId) {
        campaignsQuery = campaignsQuery.eq('hub_company_id', companyId);
      }
      
      const { data: campaigns, error: campaignsError } = await campaignsQuery;

      if (campaignsError) {
        console.warn('Erro ao buscar campanhas:', campaignsError);
      }

      // Buscar leads das campanhas separadamente para evitar joins complexos
      const { data: campaignLeads } = await supabase
        .from('mod_marketing_leads')
        .select('campaign_id, conversion_value')
        .in('campaign_id', campaigns?.map(c => c.id) || []);

      // Calcular métricas comerciais (quotes = orçamentos/vendas)
      const allQuotes = quotes || [];
      
      // Mapeamento de status: quotes usa status diferente de "won/lost"
      // Assumindo: status='approved' ou tem sale_date = venda ganha
      const wonQuotes = allQuotes.filter(q => 
        q.status === 'approved' || q.sale_date != null
      );
      
      const lostQuotes = allQuotes.filter(q => 
        q.status === 'rejected' || q.status === 'cancelled'
      );
      
      const pipelineQuotes = allQuotes.filter(q => 
        ['draft', 'pending', 'sent'].includes(q.status || '')
      );

      const valorPipeline = pipelineQuotes.reduce((sum, quote) => 
        sum + (Number(quote.total_value) || 0), 0
      );
      
      const ticketMedio = wonQuotes.length > 0 
        ? wonQuotes.reduce((sum, quote) => sum + (Number(quote.total_value) || 0), 0) / wonQuotes.length
        : 0;

      const totalClosed = wonQuotes.length + lostQuotes.length;
      const conversionRate = totalClosed > 0 ? (wonQuotes.length / totalClosed) * 100 : 0;

      // Calcular métricas de marketing
      const allCampaigns = campaigns || [];
      const totalLeads = allCampaigns.reduce((sum, campaign) => 
        sum + (campaign.conversions || 0), 0
      );
      
      const totalInvestment = allCampaigns.reduce((sum, campaign) => 
        sum + (Number(campaign.budget) || 0), 0
      );
      
      const totalRevenue = (campaignLeads || []).reduce((sum, lead) => 
        sum + (Number(lead.conversion_value) || 0), 0
      );

      const custoLeadMedio = totalLeads > 0 ? totalInvestment / totalLeads : 0;
      const roiMedio = totalInvestment > 0 
        ? ((totalRevenue - totalInvestment) / totalInvestment) * 100 
        : 0;

      // Calcular métricas financeiras baseadas nas transações (cash_entries)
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
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Despesas do mês atual
      const despesaMesAtual = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'despesa' && 
                 transactionDate.getMonth() + 1 === currentMonth && 
                 transactionDate.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Receitas do mês anterior
      const receitaMesAnterior = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'receita' && 
                 transactionDate.getMonth() + 1 === lastMonth && 
                 transactionDate.getFullYear() === lastMonthYear;
        })
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Despesas do mês anterior
      const despesaMesAnterior = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return t.type === 'despesa' && 
                 transactionDate.getMonth() + 1 === lastMonth && 
                 transactionDate.getFullYear() === lastMonthYear;
        })
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Receitas dos últimos 12 meses
      const receita12Meses = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          const twelveMonthsAgo = new Date();
          twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
          return t.type === 'receita' && transactionDate >= twelveMonthsAgo;
        })
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Despesas dos últimos 12 meses
      const despesa12Meses = allTransactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          const twelveMonthsAgo = new Date();
          twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
          return t.type === 'despesa' && transactionDate >= twelveMonthsAgo;
        })
        .reduce((sum, t) => sum + Number(t.amount), 0);

      // Calcular crescimentos
      const crescimentoReceita = receitaMesAnterior > 0 
        ? ((receitaMesAtual - receitaMesAnterior) / receitaMesAnterior) * 100 
        : 0;
      
      const crescimentoDespesa = despesaMesAnterior > 0 
        ? ((despesaMesAtual - despesaMesAnterior) / despesaMesAnterior) * 100 
        : 0;

      console.log('[Dashboard] 📊 Métricas calculadas:', {
        receita: receitaMesAtual,
        despesa: despesaMesAtual,
        quotes: allQuotes.length,
        won: wonQuotes.length,
        funis: (funnels || []).length
      });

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
        totalDeals: allQuotes.length,
        dealsWon: wonQuotes.length,
        dealsLost: lostQuotes.length,
        valorPipeline,
        ticketMedio,
        conversionRate,
        
        // CRM
        totalFunnels: (funnels || []).length,
        totalFunnelStages,
        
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
