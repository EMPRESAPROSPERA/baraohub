
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface FinancialTransaction {
  id: string;
  type: 'entrada' | 'saida';
  amount: number;
  date: string;
  description?: string;
  category_id?: string;
  cost_center_id?: string;
  deal_id?: string;
  user_id: string;
  is_recurring: boolean;
  recurring_period?: 'mensal' | 'anual';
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
  return useQuery({
    queryKey: ['financial-transactions', startDate, endDate],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_finance_transactions')
        .select(`
          *,
          financial_categories:chart_of_accounts (id, name, type),
          cost_centers (id, name)
        `)
        .order('date', { ascending: false })
        .range(0, 9999); // Garantir que puxe até 10.000 registros

      if (startDate) {
        query = query.gte('date', startDate);
      }
      if (endDate) {
        query = query.lte('date', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      console.log(`📊 Financial Transactions: ${data?.length || 0} registros carregados`);
      return data as FinancialTransaction[];
    },
  });
};

export const useCreateFinancialTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (transaction: Omit<FinancialTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'financial_categories' | 'cost_centers'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Mapear campos para a tabela base mod_finance.transactions
      const payload = {
        hub_company_id: (transaction as unknown).hub_company_id,
        date: transaction.date,
        type: transaction.type === 'entrada' ? 'receita' : 'despesa',
        amount: transaction.amount,
        description: transaction.description,
        chart_account_id: transaction.category_id,
        cost_center_id: transaction.cost_center_id,
        status: 'pago',
      };

      const { data, error } = await supabase
        .from('mod_finance.transactions')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Transação criada com sucesso!",
        description: "Nova movimentação financeira registrada.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar transação",
        description: error.message,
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
        .from('vw_mod_finance_transactions')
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
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar transação",
        description: error.message,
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
        .from('vw_mod_finance_transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-metrics'] });
      toast({
        title: "Transação excluída com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir transação",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
