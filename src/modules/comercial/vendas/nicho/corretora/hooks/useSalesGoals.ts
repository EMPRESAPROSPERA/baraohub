/**
 * Hook para metas de vendas - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface SalesGoal {
  id: string;
  user_id: string;
  title: string;
  target_value: number;
  current_value: number;
  goal_type: 'monthly' | 'quarterly' | 'yearly';
  target_month: number | null;
  target_year: number | null;
  deadline: string | null;
  status: 'active' | 'completed' | 'cancelled';
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useSalesGoals = (period?: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['sales-goals', companyId, period],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      let query = supabase
        .from('sales_goals')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      if (period === 'current') {
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        query = query
          .eq('target_month', currentMonth)
          .eq('target_year', currentYear);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as SalesGoal[];
    },
    enabled: !!companyId,
  });
};

export const useCreateSalesGoal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (goal: Omit<SalesGoal, 'id' | 'created_at' | 'updated_at' | 'user_id' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('sales_goals')
        .insert([{ 
          ...goal, 
          user_id: user.id,
          hub_company_id: companyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-goals'] });
      toast({
        title: "Sucesso",
        description: "Meta criada com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar meta",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateSalesGoal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SalesGoal> & { id: string }) => {
      const { data, error } = await supabase
        .from('sales_goals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-goals'] });
      toast({
        title: "Sucesso",
        description: "Meta atualizada com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar meta",
        variant: "destructive",
      });
    },
  });
};

export const useDeleteSalesGoal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('sales_goals')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-goals'] });
      toast({
        title: "Sucesso",
        description: "Meta excluída com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir meta",
        variant: "destructive",
      });
    },
  });
};

