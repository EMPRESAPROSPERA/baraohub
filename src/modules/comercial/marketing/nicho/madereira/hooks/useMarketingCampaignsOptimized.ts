
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: 'meta' | 'google' | 'organic';
  investment: number;
  lead_goal: number;
  actual_leads: number;
  actual_cost: number;
  conversion_rate: number;
  start_date?: string;
  end_date?: string;
  cost_center_id?: string;
  meta_account_id?: string;
  google_customer_id?: string;
  external_campaign_id?: string;
  sync_status: 'pending' | 'syncing' | 'success' | 'error';
  last_sync_at?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignInsight {
  id: string;
  campaign_id: string;
  campaign_name: string;
  date: string;
  platform: 'meta' | 'google' | 'organic';
  impressions: number;
  clicks: number;
  leads: number;
  cost: number;
  ctr: number;
  conversion_rate: number;
  cost_per_lead: number;
}

export interface CampaignFilters {
  channel?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export const useMarketingCampaigns = (filters?: CampaignFilters) => {
  return useQuery({
    queryKey: ['marketing-campaigns', filters],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_marketing_campaigns') // View
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.channel) {
        query = query.eq('channel', filters.channel);
      }

      if (filters?.startDate) {
        query = query.gte('start_date', filters.startDate);
      }

      if (filters?.endDate) {
        query = query.lte('end_date', filters.endDate);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as MarketingCampaign[];
    },
    staleTime: 300000, // 5 minutes
    refetchOnWindowFocus: true,
    refetchInterval: 60000, // 1 minute polling
  });
};

export const useCampaignInsights = (campaignId?: string, dateRange?: { start: string; end: string }) => {
  return useQuery({
    queryKey: ['campaign-insights', campaignId, dateRange],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_marketing_ad_metrics') // View
        .select('*')
        .order('date', { ascending: false });

      if (campaignId) {
        query = query.eq('campaign_id', campaignId);
      }

      if (dateRange) {
        query = query
          .gte('date', dateRange.start)
          .lte('date', dateRange.end);
      } else {
        // Default to last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        query = query.gte('date', thirtyDaysAgo.toISOString().split('T')[0]);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as CampaignInsight[];
    },
    enabled: !!campaignId || !campaignId, // Always enabled
    staleTime: 300000, // 5 minutes
    refetchOnWindowFocus: true,
    refetchInterval: 60000, // 1 minute polling
  });
};

export const useCreateMarketingCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaign: Omit<MarketingCampaign, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'actual_leads' | 'actual_cost' | 'conversion_rate' | 'sync_status' | 'last_sync_at'> & { company_id?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Buscar company_id do usuário se não foi fornecido
      let companyId = campaign.company_id;
      if (!companyId) {
        // ✅ PADRÃO OURO: Usar RPC para obter empresa padrão do contexto atual
        const { data: userCompanyId } = await supabase.rpc('get_current_user_company_id');
        
        if (userCompanyId) {
          companyId = userCompanyId;
        }
      }

      if (!companyId) {
        throw new Error('Empresa não identificada');
      }

      // Mapear campos do formulário para a estrutura real da tabela
      const { data, error } = await supabase
        .schema('mod_marketing') // Explicit schema for WRITE
        .from('campaigns')
        .insert([{ 
          company_id: companyId,
          hub_company_id: companyId, // ✅ Adicionar hub_company_id (padrão multi-tenant)
          name: campaign.name,
          platform: campaign.channel, // channel → platform
          budget: campaign.investment, // investment → budget
          start_date: campaign.start_date,
          end_date: campaign.end_date,
          user_id: user.id,
          status: 'draft',
          // Campos com valores padrão
          spent: 0,
          impressions: 0,
          clicks: 0,
          conversions: campaign.lead_goal || 0, // lead_goal → conversions (meta)
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast({
        title: "Campanha criada com sucesso!",
        description: "Nova campanha foi adicionada ao sistema.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao criar campanha",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useSyncCampaignData = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ 
      campaignId, 
      platform, 
      credentials 
    }: { 
      campaignId: string; 
      platform: 'meta' | 'google'; 
      credentials: unknown;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Update sync status to 'syncing'
      await supabase
        .from('vw_mod_marketing_campaigns')
        .update({ sync_status: 'syncing' })
        .eq('id', campaignId);

      // Call appropriate edge function
      const functionName = platform === 'meta' ? 'meta-ads-sync' : 'google-ads-sync';
      
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: {
          ...credentials,
          user_id: user.id,
          campaign_ids: [campaignId]
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaign-insights'] });
      
      toast({
        title: "Sincronização concluída!",
        description: data.message || "Dados atualizados com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro na sincronização",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useCampaignAnalytics = (dateRange?: { start: string; end: string }) => {
  const { data: insights } = useCampaignInsights(undefined, dateRange);
  
  return useQuery({
    queryKey: ['campaign-analytics', dateRange],
    queryFn: async () => {
      if (!insights) return null;
      
      // Calculate aggregated metrics
      const totalImpressions = insights.reduce((sum, insight) => sum + insight.impressions, 0);
      const totalClicks = insights.reduce((sum, insight) => sum + insight.clicks, 0);
      const totalLeads = insights.reduce((sum, insight) => sum + insight.leads, 0);
      const totalCost = insights.reduce((sum, insight) => sum + insight.cost, 0);

      const overallCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      const overallConversionRate = totalClicks > 0 ? (totalLeads / totalClicks) * 100 : 0;
      const overallCPL = totalLeads > 0 ? totalCost / totalLeads : 0;

      // Group by platform
      const platformData = insights.reduce((acc, insight) => {
        if (!acc[insight.platform]) {
          acc[insight.platform] = {
            impressions: 0,
            clicks: 0,
            leads: 0,
            cost: 0
          };
        }
        
        acc[insight.platform].impressions += insight.impressions;
        acc[insight.platform].clicks += insight.clicks;
        acc[insight.platform].leads += insight.leads;
        acc[insight.platform].cost += insight.cost;
        
        return acc;
      }, {} as Record<string, unknown>);

      // Prepare chart data
      const performanceData = insights
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map(insight => ({
          date: insight.date,
          impressions: insight.impressions,
          clicks: insight.clicks,
          leads: insight.leads,
          cost: insight.cost
        }));

      return {
        summary: {
          totalImpressions,
          totalClicks,
          totalLeads,
          totalCost,
          overallCTR,
          overallConversionRate,
          overallCPL
        },
        platformBreakdown: platformData,
        performanceData,
        rawInsights: insights
      };
    },
    enabled: !!insights,
    staleTime: 300000, // 5 minutes
    refetchOnWindowFocus: true,
    refetchInterval: 60000, // 1 minute polling
  });
};
