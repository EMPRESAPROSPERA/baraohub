import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";

export type EntityType = 'QUOTATION' | 'ORDER';

export interface SequenceSettings {
  current_value: number;
  prefix: string | null;
  padding: number;
}

export const useSequences = () => {
  const { data: companyScope } = useCompanyScope();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const getSettings = (entityType: EntityType) => useQuery({
    queryKey: ['sequence-settings', companyScope?.companyId, entityType],
    queryFn: async () => {
      if (!companyScope?.companyId) return null;

      const { data, error } = await supabase.rpc('get_sequence_settings', {
        p_company_id: companyScope.companyId,
        p_entity_type: entityType
      });

      if (error) throw error;
      
      // Data returns as an array of objects, take the first one
      return data && data.length > 0 ? (data[0] as SequenceSettings) : { current_value: 0, prefix: '', padding: 0 };
    },
    enabled: !!companyScope?.companyId,
  });

  const updateSettings = useMutation({
    mutationFn: async ({ entityType, settings }: { entityType: EntityType; settings: SequenceSettings }) => {
      if (!companyScope?.companyId) throw new Error("No company selected");

      const { error } = await supabase.rpc('update_sequence_settings', {
        p_company_id: companyScope.companyId,
        p_entity_type: entityType,
        p_current_value: settings.current_value,
        p_prefix: settings.prefix,
        p_padding: settings.padding
      });

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['sequence-settings', companyScope?.companyId, variables.entityType] });
      toast({
        title: "Sucesso",
        description: "Configurações de numeração atualizadas.",
      });
    },
    onError: (error) => {
      console.error("Failed to update sequence:", error);
      toast({
        title: "Erro",
        description: "Falha ao atualizar configurações.",
        variant: "destructive"
      });
    }
  });

  const getNextValue = async (entityType: EntityType): Promise<string> => {
    if (!companyScope?.companyId) throw new Error("No company selected");

    const { data, error } = await supabase.rpc('get_next_sequence_value', {
      p_company_id: companyScope.companyId,
      p_entity_type: entityType
    });

    if (error) throw error;
    return data as string;
  };

  return {
    getSettings,
    updateSettings,
    getNextValue
  };
};
