import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface MadeiraParaDof {
  id: string;
  nome_popular: string;
  nome_cientifico: string;
  tipo_origem: 'nativa' | 'exotica';
  mostrar_no_dof: boolean;
  hub_company_id: string;
  created_at: string;
  updated_at: string;
}

/**
 * Hook para buscar madeiras que devem aparecer no cadastro de DOF
 * Retorna apenas madeiras com mostrar_no_dof = true da tabela mod_estoque_produto_madeira
 */
export function useMadeirasParaDof() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery<MadeiraParaDof[]>({
    queryKey: ['madeiras-para-dof', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        
        .from(TABLES.MADEIRAS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('mostrar_no_dof', true)
        .order('nome_popular');

      if (error) {
        console.error('Erro ao buscar madeiras para DOF:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

