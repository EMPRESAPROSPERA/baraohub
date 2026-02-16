import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface StandardDimension {
  id: string;
  width: number;
  thickness: number;
  label?: string;
  hub_company_id?: string;
}

export interface StandardLength {
  id: string;
  length: number;
  label?: string;
}

export const useStandardDimensions = (currentCompanyId?: string) => {
    const queryClient = useQueryClient();

    // Fetch Standard Dimensions (Bitolas)
    const { data: standardDimensions = [], isLoading: isLoadingDimensions } = useQuery({
        queryKey: ['standard_dimensions'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from(TABLES.STANDARD_DIMENSIONS)
                .select('*')
                .eq('is_active', true)
                .order('thickness')
                .order('width');
            
            if (error) throw error;
            return data as StandardDimension[];
        }
    });

    // Create New Dimension Mutation
    const createDimension = useMutation({
        mutationFn: async (newDim: Partial<StandardDimension>) => {
            if (!currentCompanyId) throw new Error("Company ID is required to create a dimension.");
            const { data, error } = await supabase
                .from(TABLES.STANDARD_DIMENSIONS)
                .insert([{ 
                    ...newDim, 
                    hub_company_id: currentCompanyId,
                    is_active: true 
                }])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['standard_dimensions'] });
        }
    });

    // Fetch Standard Lengths
    const { data: standardLengths = [], isLoading: isLoadingLengths } = useQuery({
        queryKey: ['standard_lengths'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from(TABLES.STANDARD_LENGTHS)
                .select('*')
                .eq('is_active', true)
                .order('length');
            
            if (error) throw error;
            return data as StandardLength[];
        }
    });

    return {
        standardDimensions,
        standardLengths,
        createDimension,
        isLoading: isLoadingDimensions || isLoadingLengths
    };
};
