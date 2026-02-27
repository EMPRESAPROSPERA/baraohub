/**
 * Hook para categorias financeiras - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface FinancialCategory {
  id: string;
  name: string;
  type: 'receita' | 'despesa';
  is_default: boolean;
  user_id: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useFinancialCategories = (type?: 'receita' | 'despesa') => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['financial-categories', companyId, type],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      let query = supabase
        .from('financial_categories')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name', { ascending: true })
        .range(0, 999);

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      return (data || []) as FinancialCategory[];
    },
    enabled: !!companyId,
  });
};

export const useCreateFinancialCategory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (category: Omit<FinancialCategory, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'hub_company_id'>) => {
      if (!user || !companyId) throw new Error('Usuário ou empresa não identificado');

      const { data, error } = await supabase
        .from('financial_categories')
        .insert([{ 
          ...category, 
          user_id: user.id,
          hub_company_id: companyId
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-categories'] });
      toast({
        title: "Sucesso",
        description: "Categoria criada com sucesso!",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro",
        description: error.message || "Erro ao criar categoria",
        variant: "destructive",
      });
    },
  });
};

