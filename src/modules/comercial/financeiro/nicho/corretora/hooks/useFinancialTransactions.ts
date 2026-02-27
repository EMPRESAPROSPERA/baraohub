/**
 * Hook para transações financeiras - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface FinancialTransaction {
  id: string;
  type: 'entrada' | 'saida';
  value: number;
  date: string;
  description?: string;
  category_id?: string;
  cost_center_id?: string;
  deal_id?: string;
  user_id: string;
  is_recurring: boolean;
  recurring_period?: 'mensal' | 'anual';
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
  financial_categories?: {
    id: string;
    name: string;
    type: string;
  };
  cost_centers?: {
    id: string;
    name: string;
    description?: string;
  };
}

export const useFinancialTransactions = (startDate?: string, endDate?: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['financial-transactions', companyId, startDate, endDate],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      let query = supabase
        .from('financial_transactions')
        .select(`
          *,
          financial_categories (id, name, type),
          cost_centers (id, name, description)
        `)
        .eq('hub_company_id', companyId)
        .order('date', { ascending: false })
        .range(0, 9999);

      if (startDate) {
        query = query.gte('date', startDate);
      }
      if (endDate) {
        query = query.lte('date', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      return (data || []) as FinancialTransaction[];
    },
    enabled: !!companyId,
  });
};

export const useCreateFinancialTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (transaction: Omit<FinancialTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'financial_categories' | 'cost_centers' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('financial_transactions')
        .insert([{ 
          ...transaction, 
          user_id: user.id,
          hub_company_id: companyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Sucesso",
        description: "Transação criada com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar transação",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateFinancialTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FinancialTransaction> & { id: string }) => {
      const { data, error } = await supabase
        .from('financial_transactions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Sucesso",
        description: "Transação atualizada com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao atualizar transação",
        variant: "destructive",
      });
    },
  });
};

export const useDeleteFinancialTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('financial_transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Sucesso",
        description: "Transação excluída com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir transação",
        variant: "destructive",
      });
    },
  });
};

