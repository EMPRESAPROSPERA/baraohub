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
      // Flat select — vw_mod_finance_transactions não tem FK exposta para PostgREST
      let query = supabase
        .from('vw_mod_finance_transactions')
        .select('*')
        .order('date', { ascending: false })
        .range(0, 9999);

      if (startDate) query = query.gte('date', startDate);
      if (endDate) query = query.lte('date', endDate);

      const { data, error } = await query;
      if (error) throw error;

      const rows = (data ?? []) as any[];

      // Lookups separados para resolver nomes de categoria e centro de custo
      const chartIds = Array.from(new Set(rows.map(r => r.chart_account_id).filter(Boolean)));
      const ccIds = Array.from(new Set(rows.map(r => r.cost_center_id).filter(Boolean)));

      const chartById = new Map<string, { id: string; name: string; type: string }>();
      const ccById = new Map<string, { id: string; name: string; description?: string }>();

      if (chartIds.length > 0) {
        const { data: charts } = await supabase
          .from('vw_mod_finance_chart_of_accounts')
          .select('id, name, type')
          .in('id', chartIds);
        (charts ?? []).forEach((c: any) =>
          chartById.set(c.id, { id: c.id, name: c.name, type: c.type })
        );
      }

      if (ccIds.length > 0) {
        const { data: ccs } = await supabase
          .from('vw_mod_finance_cost_centers')
          .select('id, name, description')
          .in('id', ccIds);
        (ccs ?? []).forEach((c: any) =>
          ccById.set(c.id, { id: c.id, name: c.name, description: c.description })
        );
      }

      const enriched = rows.map(r => ({
        ...r,
        financial_categories: r.chart_account_id ? chartById.get(r.chart_account_id) : undefined,
        cost_centers: r.cost_center_id ? ccById.get(r.cost_center_id) : undefined,
      }));

      console.log(`📊 Financial Transactions: ${enriched.length} registros carregados`);
      return enriched as FinancialTransaction[];
    },
  });
};

export const useCreateFinancialTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (transaction: Omit<FinancialTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'financial_categories' | 'cost_centers'> & { hub_company_id?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const t = transaction as any;
      const payload = {
        hub_company_id: t.hub_company_id,
        date: transaction.date,
        type: transaction.type === 'entrada' ? 'receita' : 'despesa',
        amount: transaction.amount,
        description: transaction.description,
        chart_account_id: transaction.category_id,
        cost_center_id: transaction.cost_center_id,
        status: 'pago',
      };

      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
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
      // Remover campos enriquecidos do client antes do update
      const { financial_categories, cost_centers, ...clean } = updates as any;
      const { data, error } = await supabase
        .from('vw_mod_finance_transactions')
        .update(clean)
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
