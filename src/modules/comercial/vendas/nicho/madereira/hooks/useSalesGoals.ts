
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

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
  created_at: string;
  updated_at: string;
}

export const useSalesGoals = (period?: string) => {
  return useQuery({
    queryKey: ['sales-goals', period],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_comercial_vendas_sales_goals')
        .select('*')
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
      return data as SalesGoal[];
    },
  });
};

export const useCreateSalesGoal = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (goal: Omit<SalesGoal, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('vw_mod_comercial_vendas_sales_goals')
        .insert([{ ...goal, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-goals'] });
      toast({
        title: "Meta criada!",
        description: "Nova meta foi adicionada.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar meta",
        description: error.message,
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
        .from('vw_mod_comercial_vendas_sales_goals')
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
        title: "Meta atualizada!",
        description: "Alterações salvas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar meta",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
