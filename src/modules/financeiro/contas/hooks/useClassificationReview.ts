import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface ClassificationReviewEntry {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'receita' | 'despesa';
  status: string;
  hub_company_id: string;
  chart_account_id: string | null;
  category_name: string | null;
  category_code: string | null;
  is_active: boolean | null;
  dre_group: string | null;
  cashflow_group: string | null;
  is_shared: boolean | null;
  category_company_id: string | null;
}

export const useClassificationReview = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: entries, isLoading } = useQuery({
    queryKey: ['classification-review-entries', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      // Query para buscar lançamentos e informações da categoria
      // Usamos uma query bruta pois a view padrão pode não ter todos os campos de auditoria/DRE
      const { data, error } = await supabase
        .from('cash_entries')
        .select(`
          id,
          date,
          description,
          amount,
          type,
          status,
          hub_company_id,
          chart_account_id,
          chart_of_accounts!chart_account_id (
            name,
            code,
            is_active,
            dre_group,
            cashflow_group,
            is_shared,
            hub_company_id
          )
        `)
        .eq('hub_company_id', companyId)
        .order('date', { ascending: false });

      if (error) throw error;

      return (data || []).map((entry: any) => {
        const coa = entry.chart_of_accounts;
        return {
          id: entry.id,
          date: entry.date,
          description: entry.description,
          amount: entry.amount,
          type: entry.type === 'receita' ? 'receita' : 'despesa',
          status: entry.status,
          hub_company_id: entry.hub_company_id,
          chart_account_id: entry.chart_account_id,
          category_name: coa?.name || null,
          category_code: coa?.code || null,
          is_active: coa?.is_active ?? null,
          dre_group: coa?.dre_group || null,
          cashflow_group: coa?.cashflow_group || null,
          is_shared: coa?.is_shared ?? null,
          category_company_id: coa?.hub_company_id || null
        } as ClassificationReviewEntry;
      });
    },
    enabled: !!companyId,
  });

  const reclassifyMutation = useMutation({
    mutationFn: async ({ entryIds, chartAccountId }: { entryIds: string[], chartAccountId: string }) => {
      const { data, error } = await supabase.rpc('update_finance_entry_classification', {
        p_entry_ids: entryIds,
        p_chart_account_id: chartAccountId
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.message);
      
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['classification-review-entries'] });
      queryClient.invalidateQueries({ queryKey: ['financial-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dre-reports'] });
      queryClient.invalidateQueries({ queryKey: ['cash-flow-reports'] });
      queryClient.invalidateQueries({ queryKey: ['financial-categories'] }); // Invalida cache de categorias também
      
      toast({
        title: "Sucesso",
        description: data.message,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro na reclassificação",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  return {
    entries,
    isLoading,
    reclassify: reclassifyMutation.mutateAsync,
    isReclassifying: reclassifyMutation.isPending
  };
};
