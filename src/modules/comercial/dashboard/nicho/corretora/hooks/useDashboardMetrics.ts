/**
 * Hook para métricas do Dashboard - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface DashboardMetrics {
  totalFunnels: number;
  activeFunnels: number;
  totalDeals: number;
  totalRevenue: number;
  expectedRevenue: number;
  conversionRate: number;
  avgDealValue: number;
  totalCompanies: number;
  dealsByStage: {
    lead: number;
    qualified: number;
    proposal: number;
    negotiation: number;
    won: number;
    lost: number;
  };
  recentActivity: Array<{
    id: string;
    type: 'deal_created' | 'deal_updated' | 'deal_won' | 'deal_lost';
    title: string;
    value?: number;
    created_at: string;
  }>;
}

export const useDashboardMetrics = () => {
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['dashboard-metrics', companyId, user?.id],
    queryFn: async (): Promise<DashboardMetrics> => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      // Buscar funis
      const { data: funnels, error: funnelsError } = await supabase
        .from('vw_mod_crm_funnels')
        .select('id, is_active')
        .eq('hub_company_id', companyId);

      if (funnelsError) throw funnelsError;

      // Buscar negócios
      const { data: negocios, error: negociosError } = await supabase
        .from('negocios')
        .select('id, value, stage, created_at, updated_at')
        .eq('hub_company_id', companyId);

      if (negociosError) throw negociosError;

      // Calcular métricas
      const totalFunnels = funnels?.length || 0;
      const activeFunnels = funnels?.filter(f => f.is_active).length || 0;
      const totalDeals = negocios?.length || 0;

      // Calcular receita total (negócios ganhos)
      const negociosWon = negocios?.filter(n => n.stage === 'won' || n.stage === 'ganho') || [];
      const totalRevenue = negociosWon.reduce((sum, n) => sum + (Number(n.value) || 0), 0);

      // Calcular pipeline esperado (negócios em andamento)
      const negociosAtivos = negocios?.filter(n => 
        n.stage !== 'won' && n.stage !== 'lost' && n.stage !== 'ganho' && n.stage !== 'perdido'
      ) || [];
      const expectedRevenue = negociosAtivos.reduce((sum, n) => sum + (Number(n.value) || 0), 0);

      // Taxa de conversão
      const negociosFechados = negocios?.filter(n => 
        n.stage === 'won' || n.stage === 'lost' || n.stage === 'ganho' || n.stage === 'perdido'
      ).length || 0;
      const negociosGanhos = negociosWon.length;
      const conversionRate = negociosFechados > 0 ? (negociosGanhos / negociosFechados) * 100 : 0;

      // Ticket médio
      const avgDealValue = negociosGanhos > 0 ? totalRevenue / negociosGanhos : 0;

      // Distribuição por estágio
      const dealsByStage = {
        lead: negocios?.filter(n => n.stage === 'lead' || n.stage === 'leads').length || 0,
        qualified: negocios?.filter(n => n.stage === 'qualified' || n.stage === 'qualificado').length || 0,
        proposal: negocios?.filter(n => n.stage === 'proposal' || n.stage === 'proposta').length || 0,
        negotiation: negocios?.filter(n => n.stage === 'negotiation' || n.stage === 'negociacao').length || 0,
        won: negociosGanhos,
        lost: negocios?.filter(n => n.stage === 'lost' || n.stage === 'perdido').length || 0,
      };

      // Atividades recentes (últimos negócios)
      const recentActivity = negocios
        ?.sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())
        .slice(0, 10)
        .map(n => ({
          id: n.id,
          type: (n.stage === 'won' || n.stage === 'ganho') ? 'deal_won' as const :
                (n.stage === 'lost' || n.stage === 'perdido') ? 'deal_lost' as const :
                'deal_updated' as const,
          title: `Negócio ${n.stage === 'won' || n.stage === 'ganho' ? 'fechado' : n.stage === 'lost' || n.stage === 'perdido' ? 'perdido' : 'atualizado'}`,
          value: Number(n.value) || 0,
          created_at: n.updated_at || n.created_at,
        })) || [];

      return {
        totalFunnels,
        activeFunnels,
        totalDeals,
        totalRevenue,
        expectedRevenue,
        conversionRate,
        avgDealValue,
        totalCompanies: 0, // Será calculado posteriormente se necessário
        dealsByStage,
        recentActivity,
      };
    },
    enabled: !!user && !!companyId,
    staleTime: 1000 * 60 * 10, // 10 minutos de cache
    gcTime: 1000 * 60 * 30, // 30 minutos em cache
  });
};

