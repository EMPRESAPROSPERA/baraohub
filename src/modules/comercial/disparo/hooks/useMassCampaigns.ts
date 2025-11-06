
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { logWithTimestamp } from '../utils/objectUtils';

export interface MassCampaign {
  id: string;
  user_id: string;
  name: string;
  message_template: string;
  scheduled_for?: string;
  status: 'draft' | 'scheduled' | 'sent' | 'failed';
  leads_count: number;
  sent_count?: number;
  failed_count?: number;
  created_at: string;
  updated_at: string;
}

export const useMassCampaigns = () => {
  return useQuery({
    queryKey: ['mass-campaigns'],
    queryFn: async () => {
      logWithTimestamp('useMassCampaigns', 'Buscando campanhas em massa');
      
      const { data, error } = await supabase
        .from('mod_comercial_disparo_mass_campaigns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        logWithTimestamp('useMassCampaigns', 'Erro ao buscar campanhas', error);
        throw error;
      }
      
      logWithTimestamp('useMassCampaigns', `Campanhas encontradas: ${data?.length || 0}`);
      return data as MassCampaign[];
    },
    retry: 2,
    retryDelay: 1000,
  });
};

export const useCreateMassCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaign: Omit<MassCampaign, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      logWithTimestamp('useCreateMassCampaign', 'Criando campanha');
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const campaignWithUser = { ...campaign, user_id: user.id };

      const { data, error } = await supabase
        .from('mod_comercial_disparo_mass_campaigns')
        .insert([campaignWithUser])
        .select()
        .single();

      if (error) {
        logWithTimestamp('useCreateMassCampaign', 'Erro ao criar campanha', error);
        throw error;
      }

      logWithTimestamp('useCreateMassCampaign', 'Campanha criada com sucesso');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mass-campaigns'] });
      toast({
        title: "Campanha criada!",
        description: "Campanha criada com sucesso.",
      });
    },
    onError: (error: any) => {
      logWithTimestamp('useCreateMassCampaign', 'Erro na criação da campanha', error);
      toast({
        title: "Erro ao criar campanha",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateMassCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<MassCampaign> & { id: string }) => {
      logWithTimestamp('useUpdateMassCampaign', `Atualizando campanha ${id}`);
      
      const { data, error } = await supabase
        .from('mod_comercial_disparo_mass_campaigns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        logWithTimestamp('useUpdateMassCampaign', 'Erro ao atualizar campanha', error);
        throw error;
      }

      logWithTimestamp('useUpdateMassCampaign', 'Campanha atualizada com sucesso');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mass-campaigns'] });
      toast({
        title: "Campanha atualizada!",
        description: "Alterações salvas com sucesso.",
      });
    },
    onError: (error: any) => {
      logWithTimestamp('useUpdateMassCampaign', 'Erro ao atualizar campanha', error);
      toast({
        title: "Erro ao atualizar campanha",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

