
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface CostCenter {
  id: string;
  name: string;
  description?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

/**
 * Lê centros de custo — fonte ÚNICA, mesma usada por Configurações da Gestão
 * Financeira. Filtra por hub_company_id ativo.
 */
export const useCostCenters = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .order('name', { ascending: true })
        .range(0, 999);

      if (companyId) query = query.eq('hub_company_id', companyId);

      const { data, error } = await query;
      if (error) throw error;

      console.log(`🎯 Cost Centers (company=${companyId}): ${data?.length || 0} registros`);
      return data as CostCenter[];
    },
    enabled: !!companyId,
  });
};

export const useCreateCostCenter = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (costCenter: Omit<CostCenter, 'id' | 'created_by' | 'created_at' | 'updated_at'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .insert([{ ...costCenter, created_by: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Centro de custo criado com sucesso!",
        description: "Novo centro de custo foi adicionado ao sistema.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar centro de custo",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useUpdateCostCenter = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CostCenter> & { id: string }) => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Centro de custo atualizado com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar centro de custo",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useDeleteCostCenter = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Centro de custo excluído com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir centro de custo",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
