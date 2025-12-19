import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import type { PDFTemplate } from "../utils/PDFRendererEngine";

export interface DBTemplate {
    id: string;
    name: string;
    description: string;
    content: PDFTemplate;
    is_active: boolean;
}

export function usePDFTemplates() {
    const { companyData } = useCompanyScope();
    const queryClient = useQueryClient();

    const { data: templates = [], isLoading } = useQuery({
        queryKey: ["pdf-templates", companyData?.companyId],
        queryFn: async () => {
            if (!companyData?.companyId) return [];
            const { data, error } = await supabase
                .from('mod_comercial_pdf_templates')
                .select('*')
                .eq('hub_company_id', companyData.companyId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as DBTemplate[];
        },
        enabled: !!companyData?.companyId
    });

    const deleteTemplate = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase
                .from('mod_comercial_pdf_templates')
                .delete()
                .eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["pdf-templates"] });
        }
    });

    return {
        templates,
        isLoading,
        deleteTemplate
    };
}
