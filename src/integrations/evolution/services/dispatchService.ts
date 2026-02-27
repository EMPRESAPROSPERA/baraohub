
import { supabase } from '@/integrations/supabase/client';
import { ApiResponse } from "@/core/types";
import type { ProcessedLead } from "@/modules/comercial/disparo/_base/types";

export class DispatchService {
  static async dispatchCampaign(params: {
    campaignId: string;
    webhookUrl: string;
    leads: ProcessedLead[];
    channel: 'whatsapp' | 'email' | 'both';
  }): Promise<ApiResponse<unknown>> {
    try {
      console.log('DispatchService: Iniciando disparo', params.channel);
      
      const { campaignId, webhookUrl, leads, channel } = params;

      // Buscar dados da campanha
      const { data: campaign, error: campaignError } = await supabase
        .from('mod_comercial_disparo_mass_campaigns')
        .select('*')
        .eq('id', campaignId)
        .single();

      if (campaignError || !campaign) {
        throw new Error('Campanha não encontrada');
      }

      const dispatchResults = [];

      // Simular disparo baseado no canal
      if (channel === 'whatsapp' || channel === 'both') {
        const whatsappResult = await this.dispatchWhatsApp(webhookUrl, campaign, leads);
        dispatchResults.push({ channel: 'whatsapp', result: whatsappResult });
      }

      if (channel === 'email' || channel === 'both') {
        const emailResult = await this.dispatchEmail(campaign, leads);
        dispatchResults.push({ channel: 'email', result: emailResult });
      }

      return { 
        data: dispatchResults, 
        success: true 
      };
    } catch (error: unknown) {
      console.error('DispatchService: Erro no disparo:', error);
      return { 
        data: null, 
        error: error.message || 'Erro no disparo',
        success: false 
      };
    }
  }

  private static async dispatchWhatsApp(webhookUrl: string, campaign: unknown, leads: ProcessedLead[]) {
    // Implementação do disparo WhatsApp
    return { status: 'sent', count: leads.length, channel: 'whatsapp' };
  }

  private static async dispatchEmail(campaign: unknown, leads: ProcessedLead[]) {
    // Implementação do disparo Email
    return { status: 'sent', count: leads.length, channel: 'email' };
  }

  static async saveDispatchHistory(params: {
    campaign_id: string;
    leads_count: number;
    webhook_url: string;
    payload: unknown;
    status: string;
    error_message?: string;
  }): Promise<void> {
    try {
      await supabase
        .from('mod_comercial_disparo_campaign_dispatches_history')
        .insert([{
          ...params,
          dispatched_at: new Date().toISOString(),
          user_id: (await supabase.auth.getUser()).data.user?.id
        }]);
    } catch (error) {
      console.error('DispatchService: Erro ao salvar histórico:', error);
    }
  }
}
