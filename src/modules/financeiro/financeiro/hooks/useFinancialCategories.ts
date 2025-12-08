
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";

export interface FinancialCategory {
  id: string;
  name: string;
  type: 'receita' | 'despesa';
  is_default: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export const useFinancialCategories = (type?: 'receita' | 'despesa') => {
  return useQuery({
    queryKey: ['financial-categories', type],
    queryFn: async () => {
      let query = supabase
        .from('financial_categories')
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
    mutationFn: async (category: Omit<FinancialCategory, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('financial_categories')
        .insert([{ ...category, user_id: user.id }])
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
