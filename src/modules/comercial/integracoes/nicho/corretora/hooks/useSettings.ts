/**
 * Hook para configurações - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { toast } from 'sonner';

export interface Setting {
  id: string;
  key: string;
  value: string;
  category: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

export const useSettings = (category?: string) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['settings', companyId, category],
    queryFn: async (): Promise<Setting[]> => {
      if (!companyId) throw new Error('Empresa não identificada');

      let query = supabase
        .from('settings')
        .select('*')
        .eq('hub_company_id', companyId);

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as Setting[];
    },
    enabled: !!companyId,
  });
};

export const useUpdateSetting = () => {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async ({ key, value, category }: { key: string; value: string; category: string }) => {
      if (!companyId) throw new Error('Empresa não identificada');

      // Verificar se já existe
      const { data: existing } = await supabase
        .from('settings')
        .select('id')
        .eq('key', key)
        .eq('hub_company_id', companyId)
        .single();

      if (existing) {
        // Atualizar
        const { data, error } = await supabase
          .from('settings')
          .update({ value })
          .eq('id', existing.id)
          .eq('hub_company_id', companyId)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Criar
        const { data, error } = await supabase
          .from('settings')
          .insert({
            key,
            value,
            category,
            hub_company_id: companyId
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('Configuração salva com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao salvar configuração:', error);
      toast.error('Erro ao salvar configuração');
    },
  });
};

