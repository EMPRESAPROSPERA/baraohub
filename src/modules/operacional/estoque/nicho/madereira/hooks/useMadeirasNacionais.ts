import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface MadeiraNacional {
  id: string;
  nome_popular: string;
  nome_cientifico: string;
  tipo_origem: 'nativa' | 'exotica';
  mostrar_no_dof: boolean;
  hub_company_id: string;
  created_at: string;
  updated_at: string;
  // Campos legados mantidos para compatibilidade
  is_nacional?: boolean;
}

/**
 * Hook para buscar madeiras nativas da tabela mod_estoque_produto_madeira
 * Retorna apenas madeiras com tipo_origem = 'nativa'
 */
export function useMadeirasNacionais() {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery<MadeiraNacional[]>({
    queryKey: ['madeiras-nacionais', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select(`
          id, 
          nome_popular:popular_name, 
          nome_cientifico:scientific_name, 
          tipo_origem, 
          mostrar_no_dof, 
          hub_company_id, 
          created_at, 
          updated_at
        `)
        .eq('hub_company_id', companyId)
        .eq('tipo_origem', 'nativa')
        .order('popular_name');

      if (error) {
        console.error('Erro ao buscar madeiras nativas:', error);
        throw error;
      }

      return data || [];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

