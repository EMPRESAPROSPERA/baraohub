import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

/**
 * Hook para verificar se um número de DOF já existe
 * 
 * @param dofNumber - Número do DOF a verificar
 * @param companyId - ID da empresa
 * @param enabled - Se a query deve ser executada (útil para debounce)
 */
export function useCheckDofExists(
  dofNumber: string,
  companyId: string | undefined,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: ['check-dof-exists', dofNumber, companyId],
    queryFn: async () => {
      const trimmedDof = dofNumber?.trim();
      
      if (!trimmedDof || !companyId) {
        return { exists: false };
      }

      // Usar a mesma lógica do useCreateDofLote - comparação exata sem trim na query
      // mas normalizar o input para evitar problemas com espaços
      const { data, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .select('id, dof_number')
        .eq('hub_company_id', companyId)
        .eq('dof_number', trimmedDof)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        // PGRST116 = no rows returned (não é um erro)
        console.error('[useCheckDofExists] ❌ Erro ao verificar DOF:', error);
        return { exists: false, error: error.message };
      }

      return { exists: !!data };
    },
    enabled: enabled && !!dofNumber?.trim() && !!companyId,
    staleTime: 0, // Sempre verificar novamente
    gcTime: 0, // Não cachear
    retry: false, // Não tentar novamente em caso de erro
  });
}

