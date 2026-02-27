
import { supabase } from '@/integrations/supabase/client';
import { ApiResponse } from "@/core/types";
import type { CampaignData } from "@/modules/comercial/disparo/_base/types";

export class CampaignService {
  static async createCampaign(campaignData: CampaignData): Promise<ApiResponse<unknown>> {
    try {
      console.log('🚀 CampaignService: Criando campanha', campaignData);
      
      // Get current user ID
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase
        .from('mod_comercial_disparo_mass_campaigns')
        .insert([{
          name: campaignData.name,
          funnel_id: campaignData.funnel_id,
          stage: campaignData.stage,
          message: campaignData.message,
          image_url: campaignData.image_url || null,
          video_url: campaignData.video_url || null,
          json_config: campaignData.json_config || {},
          status: 'draft',
          user_id: user.id
        }])
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao criar campanha:', error);
        throw error;
      }

      console.log('✅ Campanha criada:', data);
      return { data, success: true };
    } catch (error: unknown) {
      console.error('❌ Erro na criação:', error);
      return { 
        data: null, 
        error: error.message || 'Erro ao criar campanha',
        success: false 
      };
    }
  }

  static async validateCampaignData(campaignData: CampaignData): Promise<string[]> {
    const errors: string[] = [];

    if (!campaignData.name?.trim()) {
      errors.push('Nome da campanha é obrigatório');
    }

    if (!campaignData.message?.trim()) {
      errors.push('Mensagem é obrigatória');
    }

    if (!campaignData.funnel_id) {
      errors.push('Funil é obrigatório');
    }

    if (!campaignData.stage) {
      errors.push('Etapa é obrigatória');
    }

    return errors;
  }

  static async getCampaignHistory(userId: string) {
    const { data, error } = await supabase
      .from('mod_comercial_disparo_mass_campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Erro ao buscar histórico:', error);
      throw error;
    }

    return data || [];
  }
}
