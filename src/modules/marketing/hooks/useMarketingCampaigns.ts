import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: 'google' | 'meta' | 'organico';
  investment: number;
  start_date: string | null;
  end_date: string | null;
  lead_goal: number;
  actual_leads?: number;
  actual_cost?: number;
  conversion_rate?: number;
  cost_center_id?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignLead {
  id: string;
  campaign_id: string;
  lead_name: string;
  lead_phone: string | null;
  lead_email: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  conversion_value: number;
  created_at: string;
  updated_at: string;
}

export const useMarketingCampaigns = () => {
  return useQuery({
    queryKey: ['marketing-campaigns'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketing_campaigns')
        .select(`
          *,
          campaign_leads (
            id,
            conversion_value
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Calcular métricas em tempo real
      return data.map(campaign => {
        const leads = campaign.campaign_leads || [];
        const actualLeads = campaign.actual_leads || leads.length;
        const totalConversionValue = leads.reduce((sum, lead) => sum + (lead.conversion_value || 0), 0);
        const cpl = campaign.actual_cost && actualLeads > 0 ? campaign.actual_cost / actualLeads : 0;
        const roi = campaign.investment && totalConversionValue > 0 
          ? ((totalConversionValue - campaign.investment) / campaign.investment) * 100 
          : 0;

        return {
          ...campaign,
          calculated_cpl: cpl,
          calculated_roi: roi,
          total_conversion_value: totalConversionValue
        };
      }) as (MarketingCampaign & { 
        calculated_cpl: number; 
        calculated_roi: number; 
        total_conversion_value: number;
        campaign_leads?: any[];
      })[];
    },
  });
};

export const useCampaignLeads = (campaignId: string) => {
  return useQuery({
    queryKey: ['campaign-leads', campaignId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campaign_leads')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as CampaignLead[];
    },
  });
};

export const useCreateMarketingCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (campaign: Omit<MarketingCampaign, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'actual_leads' | 'actual_cost' | 'conversion_rate'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('marketing_campaigns')
        .insert([{ 
          ...campaign, 
          user_id: user.id,
          actual_leads: 0,
          actual_cost: 0,
          conversion_rate: 0
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast.success('Campanha criada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar campanha:', error);
      toast.error('Erro ao criar campanha');
    },
  });
};
