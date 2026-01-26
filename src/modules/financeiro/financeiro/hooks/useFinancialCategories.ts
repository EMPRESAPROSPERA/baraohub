
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface FinancialCategory {
  id: string;
  name: string;
  type: 'receita' | 'despesa';
  code: string;
  parent_id?: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useFinancialCategories = (type?: 'receita' | 'despesa') => {
  return useQuery({
    queryKey: ['financial-categories', type],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .order('name', { ascending: true })
        .range(0, 999); // Suportar até 1.000 categorias

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      console.log(`📂 Financial Categories (${type || 'todas'}): ${data?.length || 0} registros`);
      return data as FinancialCategory[];
    },
  });
};

export const useCreateFinancialCategory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (category: Omit<FinancialCategory, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .insert([category])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-categories'] });
      toast({
        title: "Categoria criada com sucesso!",
        description: "Nova categoria financeira adicionada.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar categoria",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};
