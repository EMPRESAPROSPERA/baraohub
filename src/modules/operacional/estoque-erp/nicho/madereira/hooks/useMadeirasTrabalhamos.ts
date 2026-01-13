import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface MadeiraTrabalhamos {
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
 * Hook para buscar madeiras que a empresa trabalha
 * Retorna apenas madeiras com trabalhamos_com = true da tabela mod_estoque_produto_madeira
 */
export function useMadeirasTrabalhamos() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery<MadeiraTrabalhamos[]>({
    queryKey: ['madeiras-trabalhamos', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        
        .from(TABLES.MADEIRAS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('trabalhamos_com', true)
        .order('nome_popular');

      if (error) {
        console.error('Erro ao buscar madeiras que trabalhamos:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

