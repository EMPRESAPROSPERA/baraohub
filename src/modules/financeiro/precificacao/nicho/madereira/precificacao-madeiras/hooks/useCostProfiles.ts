import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';

export interface CostProfile {
  id: string;
  company_id: string;
  product_id: string;
  channel: string;
  purchase_unit: string | null;
  purchase_cost: number;
  freight_cost: number;
  loss_percent: number;
  tax_out_percent: number;
  card_fee_percent: number;
  marketplace_fee_percent: number;
  commission_percent: number;
  logistics_out_cost: number;
  created_at: string;
  updated_at: string;
}

export const useCostProfiles = (companyId: string | null) => {
  const queryClient = useQueryClient();

  const { data: costProfiles, isLoading } = useQuery({
    queryKey: ['cost_profiles', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_profiles') // Call generic view directly
        .select('*, products:vw_mod_stock_catalog_items(name, sku)')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const createCostProfile = useMutation({
    mutationFn: async (profile: Omit<CostProfile, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_profiles')
        .insert([profile])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost_profiles', companyId] });
      toast.success('Perfil de custo criado com sucesso');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao criar perfil: ${error.message}`);
    }
  });

  const updateCostProfile = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<CostProfile> & { id: string }) => {
      const { data, error } = await supabase
        .from('vw_mod_finance_cost_profiles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost_profiles', companyId] });
      toast.success('Perfil de custo atualizado');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao atualizar: ${error.message}`);
    }
  });

  const deleteCostProfile = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vw_mod_finance_cost_profiles')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost_profiles', companyId] });
      toast.success('Perfil de custo excluído');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao excluir: ${error.message}`);
    }
  });

  return {
    costProfiles,
    isLoading,
    createCostProfile,
    updateCostProfile,
    deleteCostProfile
  };
};
