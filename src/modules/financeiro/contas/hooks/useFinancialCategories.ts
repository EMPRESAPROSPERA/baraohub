import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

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

/**
 * Lê o plano de contas (chart_of_accounts) — fonte ÚNICA, mesma usada pelo
 * módulo Configurações da Gestão Financeira. Filtra por hub_company_id ativo
 * para garantir que cada nicho (Móveis/Madeiras) veja apenas seu plano.
 */
export const useFinancialCategories = (type?: 'receita' | 'despesa') => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['financial-categories', companyId, type],
    queryFn: async () => {
      let query = supabase
        .from('vw_mod_finance_chart_of_accounts')
        .select('*')
        .order('name', { ascending: true })
        .range(0, 999);

      if (companyId) query = query.eq('hub_company_id', companyId);
      if (type) query = query.eq('type', type);

      const { data, error } = await query;
      if (error) throw error;

      console.log(`📂 Financial Categories (company=${companyId}, type=${type || 'todas'}): ${data?.length || 0} registros`);
      return data as FinancialCategory[];
    },
    enabled: !!companyId,
  });
};

export const useCreateFinancialCategory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (category: Omit<FinancialCategory, 'id' | 'created_at' | 'updated_at'>) => {
      const payload = { ...category, hub_company_id: category.hub_company_id ?? companyId };
      const { data, error } = await supabase
        .from('vw_mod_finance_chart_of_accounts')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financial-categories'] });
      queryClient.invalidateQueries({ queryKey: ['chart-of-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['chart-accounts'] });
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
