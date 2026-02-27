/**
 * Hook para campanhas em massa - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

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
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useMassCampaigns = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['mass-campaigns', companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');
      
      const { data, error } = await supabase
        .from('mass_campaigns')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as MassCampaign[];
    },
    enabled: !!companyId,
  });
};

export const useCreateMassCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (campaign: Omit<MassCampaign, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('mass_campaigns')
        .insert([{ 
          ...campaign, 
          user_id: user.id,
          hub_company_id: companyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mass-campaigns'] });
      toast({
        title: "Sucesso",
        description: "Campanha criada com sucesso!",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar campanha",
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
      const { data, error } = await supabase
        .from('mass_campaigns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mass-campaigns'] });
      toast({
        title: "Sucesso",
        description: "Campanha atualizada com sucesso!",
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar campanha",
        variant: "destructive",
      });
    },
  });
};

