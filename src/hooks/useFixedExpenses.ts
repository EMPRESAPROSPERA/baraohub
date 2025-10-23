import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface FixedExpense {
  id: string;
  company_id: string;
  category: string;
  description: string;
  monthly_amount: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const useFixedExpenses = (companyId: string) => {
  const queryClient = useQueryClient();

  const { data: expenses, isLoading } = useQuery({
    queryKey: ['fixed_expenses', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fixed_expenses')
        .select('*')
        .eq('company_id', companyId)
        .eq('is_active', true)
        .order('category', { ascending: true });
      
      if (error) throw error;
      return data as FixedExpense[];
    },
    enabled: !!companyId
  });

  const createExpense = useMutation({
    mutationFn: async (expense: Omit<FixedExpense, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('fixed_expenses')
        .insert(expense)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed_expenses', companyId] });
      toast.success('Despesa fixa criada com sucesso');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao criar despesa: ${error.message}`);
    }
  });

  const updateExpense = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FixedExpense> & { id: string }) => {
      const { data, error } = await supabase
        .from('fixed_expenses')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed_expenses', companyId] });
      toast.success('Despesa atualizada com sucesso');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar despesa: ${error.message}`);
    }
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('fixed_expenses')
        .update({ is_active: false })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed_expenses', companyId] });
      toast.success('Despesa removida com sucesso');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao remover despesa: ${error.message}`);
    }
  });

  const totalMonthlyExpenses = expenses?.reduce((sum, exp) => sum + Number(exp.monthly_amount), 0) || 0;

  return {
    expenses,
    isLoading,
    totalMonthlyExpenses,
    createExpense: createExpense.mutate,
    updateExpense: updateExpense.mutate,
    deleteExpense: deleteExpense.mutate,
    isCreating: createExpense.isPending,
    isUpdating: updateExpense.isPending,
    isDeleting: deleteExpense.isPending
  };
};
