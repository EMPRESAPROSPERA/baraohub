import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Setting {
  id: string;
  key: string;
  value: unknown;
  category: string;
  description?: string;
}

/**
 * Hook para buscar settings por categoria
 */
export function useSettings(category: string) {
  return useQuery({
    queryKey: ['settings', category],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_settings')
        .select('*')
        .eq('category', category);

      if (error) throw error;
      return data as Setting[];
    }
  });
}

/**
 * Hook para salvar setting
 */
export function useSaveSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (setting: {
      key: string;
      value: unknown;
      category: string;
      description?: string;
    }) => {
      const { data, error } = await supabase
        .from('vw_core_settings')
        .upsert({
          key: setting.key,
          value: setting.value,
          category: setting.category,
          description: setting.description
        }, {
          onConflict: 'key,category'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['settings', variables.category] });
      toast.success('Configuração salva com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao salvar configuração:', error);
      toast.error('Erro ao salvar configuração');
    }
  });
}











