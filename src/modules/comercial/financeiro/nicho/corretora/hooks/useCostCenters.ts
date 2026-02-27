/**
 * Hook para centros de custo - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface CostCenter {
  id: string;
  name: string;
  description?: string;
  user_id: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useCostCenters = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['cost-centers', companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name', { ascending: true });

      if (error) throw error;
      return (data || []) as CostCenter[];
    },
    enabled: !!companyId,
  });
};

export const useCreateCostCenter = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (costCenter: Omit<CostCenter, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('vw_mod_finance_cost_centers')
        .insert([{ 
          ...costCenter, 
          user_id: user.id,
          hub_company_id: companyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-centers'] });
      toast({
        title: "Sucesso",
        description: "Centro de custo criado com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar centro de custo",
        variant: "destructive",
      });
    },
  });
};

