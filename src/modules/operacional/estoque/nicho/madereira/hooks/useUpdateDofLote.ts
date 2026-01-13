import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { toast } from 'sonner';
import type { CreateDofLoteInput } from '../types/dof.types';

export function useUpdateDofLote(companyId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CreateDofLoteInput> }) => {
      // Resolver species_id para a tabela mod_estoque_especies_catalogo (similar ao useCreateDofLote)
      let finalSpeciesId = data.species_id;
      let finalScientificName = data.scientific_name;

      if (data.species_id) {
        // Verificar se é ID da tabela mod_estoque_produto_madeira
        // Não filtramos por hub_company_id aqui porque o ID é único e a madeira
        // pode ter sido criada em uma empresa diferente mas estar disponível para uso
        const { data: madeira } = await supabase
          
          .from(TABLES.MADEIRAS)
          .select('id, nome_popular, nome_cientifico')
          .eq('id', data.species_id)
          .maybeSingle();

        if (madeira) {
          // Buscar ou criar espécie correspondente em mod_estoque_especies_catalogo
          const { data: existingSpecies } = await supabase
            .from(TABLES.SPECIES_CATALOG)
            .select('id, scientific_name')
            .eq('hub_company_id', companyId)
            .eq('popular_name', madeira.nome_popular)
            .maybeSingle();

          if (existingSpecies) {
            finalSpeciesId = existingSpecies.id;
            finalScientificName = existingSpecies.scientific_name || madeira.nome_cientifico;
          } else {
            // Criar nova espécie no mod_estoque_especies_catalogo
            const { data: newSpecies, error: speciesError } = await supabase
              .from(TABLES.SPECIES_CATALOG)
              .insert({
                hub_company_id: companyId,
                popular_name: madeira.nome_popular,
                scientific_name: madeira.nome_cientifico,
                is_global: false,
              })
              .select()
              .single();

            if (speciesError) {
              console.error('Erro ao criar espécie:', speciesError);
              throw new Error(`Erro ao cadastrar espécie ${madeira.nome_popular}. Tente novamente.`);
            }

            finalSpeciesId = newSpecies.id;
            finalScientificName = newSpecies.scientific_name;
          }
        }
        // Se não for ID de mod_estoque_produto_madeira, assume que já é um ID válido de mod_estoque_especies_catalogo
      }

      const { data: updated, error } = await supabase
        .from(TABLES.DOF_LOTES)
        .update({
          dof_number: data.dof_number,
          color_tag: data.color_tag,
          species_id: finalSpeciesId || data.species_id,
          scientific_name: finalScientificName || data.scientific_name,
          supplier_id: data.supplier_id || null,
          unit: data.unit,
          initial_quantity: data.initial_quantity,
          unit_price: data.unit_price,
          total_price: data.total_price,
          entry_date: data.entry_date,
          notes: data.notes || null,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      toast.success('DOF atualizado com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao atualizar DOF');
    },
  });
}
