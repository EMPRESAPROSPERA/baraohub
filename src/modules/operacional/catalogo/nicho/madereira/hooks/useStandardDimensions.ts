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

    // Fetch Standard Dimensions (Bitolas) form Unified Table
    const { data: standardDimensions = [], isLoading: isLoadingDimensions } = useQuery({
        queryKey: ['standard_dimensions'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('mod_stock.catalog_dimension_standards')
                .select('*')
                .eq('is_active', true)
                .order('created_at', { ascending: false });
            
            if (error) throw error;
            
            // Map unified structure (JSONB dimensions) to flat structure expected by UI
            return data.map((item: any) => {
                // Safely extract dimensions from the JSON column
                const width = Number(item.dimensions?.width || item.value_main || 0);
                const thickness = Number(item.dimensions?.thickness || item.dimensions?.height || item.value_secondary || 0);
                
                return {
                    id: item.id,
                    width,
                    thickness,
                    label: item.label,
                    hub_company_id: item.hub_company_id
                };
            }) as StandardDimension[];
        }
    });

    // Create New Dimension Mutation (Unified)
    const createDimension = useMutation({
        mutationFn: async (newDim: Partial<StandardDimension>) => {
            if (!currentCompanyId) throw new Error("Company ID is required to create a dimension.");
            
            // Construct the payload for the unified table
            const finalWidth = Number(newDim.width);
            const finalThickness = Number(newDim.thickness);
            const label = newDim.label || `${finalThickness}x${finalWidth}`; // Ex: 2.5x15

            const { data, error } = await supabase
                .from('mod_stock.catalog_dimension_standards')
                .insert([{ 
                    hub_company_id: currentCompanyId,
                    schema_type: 'timber', // Default schema for Wood features
                    label: label,
                    dimensions: {
                        width: finalWidth,
                        thickness: finalThickness // Mapping to common schema keys
                    },
                    value_main: finalWidth, // Redundancy for easy SQL querying if needed
                    value_secondary: finalThickness,
                    is_active: true 
                }])
                .select()
                .single();
            
            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['standard_dimensions'] });
            queryClient.invalidateQueries({ queryKey: ['dimension-standards'] }); // Also invalidate Manager query
        }
    });

    return {
        standardDimensions,
        createDimension,
        isLoading: isLoadingDimensions
    };
};
