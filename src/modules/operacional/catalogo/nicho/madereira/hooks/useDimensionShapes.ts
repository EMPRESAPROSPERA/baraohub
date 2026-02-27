import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useToast } from "@/core/ui/hooks/useToast";

export interface DimensionShape {
    id: string;
    hub_company_id: string | null;
    name: string;
    code: string | null;
    description: string | null;
    comments: string | null;
    sort_order: number | null;
    label_width: string;
    label_height: string;
    label_length: string;
    description_width?: string | null;
    description_height?: string | null;
    description_length?: string | null;
    order_sequence: string[];
    is_standard: boolean;
    is_active: boolean;
}

export function useDimensionShapes() {
    const { data: companyData } = useCompanyScope();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: shapes = [], isLoading } = useQuery({
        queryKey: ['dimension-shapes', companyData.companyId],
        queryFn: async () => {
            if (!companyData.companyId) return [];
            
            // Fetch standard shapes AND company specific shapes
            const { data, error } = await supabase
                .from(TABLES.CATALOG_DIMENSION_SHAPES)
                .select('*')
                .or(`hub_company_id.eq.${companyData.companyId},is_standard.eq.true`)
                .order('name');
                
            if (error) throw error;
            return data as DimensionShape[];
        },
        enabled: !!companyData.companyId
    });

    const createShape = useMutation({
        mutationFn: async (shape: Partial<DimensionShape>) => {
            const payload = {
                ...shape,
                hub_company_id: companyData.companyId,
                is_standard: false // User created shapes are never standard by default
            };
            
            const { data, error } = await supabase
                .from(TABLES.CATALOG_DIMENSION_SHAPES)
                .insert(payload)
                .select()
                .single();
                
            if (error) throw error;
            return data;
        },
        onSuccess: () => {
             queryClient.invalidateQueries({ queryKey: ['dimension-shapes'] });
             toast({ title: "Sucesso", description: "Nova forma dimensional criada!" });
        },
        onError: (err: unknown) => {
            console.error(err);
            toast({ title: "Erro", description: "Erro ao criar forma: " + err.message, variant: "destructive" });
        }
    });

    return {
        shapes,
        isLoading,
        createShape
    };
}
