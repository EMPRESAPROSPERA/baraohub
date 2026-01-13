import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface MadeiraAll {
  id: string;
  nome_popular: string;
  nome_cientifico: string;
  tipo_origem: 'nativa' | 'exotica';
  mostrar_no_dof: boolean;
  trabalhamos_com: boolean;
  hub_company_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * Hook para buscar TODAS as madeiras cadastradas (sem filtrar por trabalhamos_com)
 * Ordena por trabalhamos_com (true primeiro) e depois por nome popular
 */
export function useMadeirasAll() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery<MadeiraAll[]>({
    queryKey: ['madeiras-all', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        
        .from(TABLES.MADEIRAS)

        .select('*')
        .eq('hub_company_id', companyId)
        .order('trabalhamos_com', { ascending: false })
        .order('nome_popular');

      if (error) {
        console.error('Erro ao buscar todas as madeiras:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

