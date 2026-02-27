/**
 * Hook para gestão de funis - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface Funnel {
  id: string;
  name: string;
  description?: string | null;
  type?: string | null;
  color?: string | null;
  is_active?: boolean;
  hub_company_id?: string;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
}

export const useFunnels = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['funnels', companyId],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_crm_funnels')
        .select('*');

      // Filtrar por empresa se disponível
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      return data as Funnel[];
    },
    enabled: !!companyId,
  });
};

export const useCreateFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (funnel: Omit<Funnel, 'id' | 'created_at' | 'updated_at'>) => {
      const funnelData = {
        ...funnel,
        hub_company_id: funnel.hub_company_id || companyId
      };

      const { data, error } = await supabase
        .from('vw_mod_crm_funnels')
        .insert(funnelData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil criado',
        description: 'O funil foi criado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao criar funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Funnel> & { id: string }) => {
      const { data, error } = await supabase
        .from('vw_mod_crm_funnels')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil atualizado',
        description: 'O funil foi atualizado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao atualizar funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteFunnel = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_crm_funnels')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['funnels'] });
      queryClient.invalidateQueries({ queryKey: ['available-funnels'] });
      toast({
        title: 'Funil excluído',
        description: 'O funil foi excluído com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao excluir funil',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useFunnelWithStages = (funnelId: string) => {
  return useQuery({
    queryKey: ['funnel-with-stages', funnelId],
    queryFn: async () => {
      if (!funnelId) return null;

      const { data: funnel, error: funnelError } = await supabase
        .from('vw_mod_crm_funnels')
        .select('*')
        .eq('id', funnelId)
        .single();

      if (funnelError) throw funnelError;

      const { data: stages, error: stagesError } = await supabase
        .from('vw_mod_crm_funnel_stages')
        .select('*')
        .eq('funnel_id', funnelId)
        .order('position');

      if (stagesError) throw stagesError;

      return {
        ...funnel,
        stages: stages || [],
      };
    },
    enabled: !!funnelId,
  });
};

