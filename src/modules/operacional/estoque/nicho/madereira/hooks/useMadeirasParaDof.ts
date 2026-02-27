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

      // ALTERAÇÃO: Buscar de mod_stock.especies_catalogo em vez de mod_stock.madeiras
      // para garantir IDs compatíveis com a FK da tabela de DOFs.
      const { data, error } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select(`
          id, 
          nome_popular:popular_name, 
          nome_cientifico:scientific_name,
          is_global,
          hub_company_id,
          created_at
        `)
        .or(`hub_company_id.eq.${companyId},is_global.eq.true`)
        .eq('trabalhamos_com', true)
        .eq('mostrar_no_dof', true)
        .order('popular_name');

      if (error) {
        console.error('Erro ao buscar madeiras para DOF:', error);
        throw error;
      }

      // Mapear para interface esperada e adicionar campos faltantes com defaults
      return (data || []).map((item: unknown) => ({
        id: item.id,
        nome_popular: item.nome_popular,
        nome_cientifico: item.nome_cientifico,
        tipo_origem: 'nativa' as const, // Default safe
        mostrar_no_dof: true, // Sempre true pois estamos listando todas
        hub_company_id: item.hub_company_id,
        created_at: item.created_at,
        updated_at: item.created_at // Fallback
      }));
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

