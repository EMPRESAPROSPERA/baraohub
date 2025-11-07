import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface FunnelStage {
  id: string;
  funnel_id: string;
  name: string;
  position: number;
  color?: string | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export const useFunnelStages = (funnelId: string) => {
  return useQuery({
    queryKey: ['funnel-stages', funnelId],
    queryFn: async () => {
      if (!funnelId) return [];
      
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .select('*')
        .eq('funnel_id', funnelId)
        .order('position');

      if (error) throw error;
      return data as FunnelStage[];
    },
    enabled: !!funnelId,
  });
};

export const useCreateFunnelStage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (stage: Omit<FunnelStage, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .insert({
          ...stage,
          is_global: true, // Por padrão, etapas herdam o escopo global
          effective_scope: 'global'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['funnel-stages', variables.funnel_id] });
      toast({
        title: 'Estágio criado',
        description: 'O estágio foi criado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao criar estágio',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateFunnelStage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, funnel_id, ...updates }: Partial<FunnelStage> & { id: string; funnel_id: string }) => {
      const { data, error } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['funnel-stages', variables.funnel_id] });
      toast({
        title: 'Estágio atualizado',
        description: 'O estágio foi atualizado com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao atualizar estágio',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteFunnelStage = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      // Buscar o funnel_id antes de deletar para invalidar o cache correto
      const { data: stage } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .select('funnel_id')
        .eq('id', id)
        .single();
      
      const { error } = await supabase
        .from('mod_comercial_crm_funnel_stages')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      return { funnel_id: stage?.funnel_id };
    },
    onSuccess: (result) => {
      if (result?.funnel_id) {
        queryClient.invalidateQueries({ queryKey: ['funnel-stages', result.funnel_id] });
      }
      queryClient.invalidateQueries({ queryKey: ['funnel-stages'] });
      toast({
        title: 'Estágio excluído',
        description: 'O estágio foi excluído com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao excluir estágio',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useReorderFunnelStages = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ funnel_id, stages }: { funnel_id: string; stages: Array<{ id: string; position: number }> }) => {
      // Atualizar ordem de cada estágio
      const promises = stages.map(({ id, position }) =>
        supabase
          .from('mod_comercial_crm_funnel_stages')
          .update({ position })
          .eq('id', id)
      );

      const results = await Promise.all(promises);
      
      // Verificar se houve algum erro
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        throw new Error(`Erro ao reordenar ${errors.length} estágio(s)`);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['funnel-stages', variables.funnel_id] });
      toast({
        title: 'Estágios reordenados',
        description: 'A ordem dos estágios foi atualizada com sucesso.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Erro ao reordenar estágios',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};
