import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useEffect } from "react";
import type { PDFTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";
import { TABLES } from "@/core/utils/supabase-tables";

export interface DBTemplate {
    id: string;
    name: string;
    description: string;
    content: PDFTemplate;
    is_active: boolean;
    created_at?: string;
}

export function usePDFTemplates() {
    const { data: companyData } = useCompanyScope();
    const queryClient = useQueryClient();

    const { data: templates = [], isLoading } = useQuery({
        queryKey: ["pdf-templates", companyData?.companyId],
        queryFn: async () => {
            if (!companyData?.companyId) return [];
            const { data, error } = await supabase
                .from(TABLES.PDF_TEMPLATES)
                .select('*')
                .eq('hub_company_id', companyData.companyId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            return data as DBTemplate[];
        },
        enabled: !!companyData?.companyId
    });

    // Subscrição em tempo real
    useEffect(() => {
        if (!companyData?.companyId) return;

        const channel = supabase
            .channel('pdf-templates-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: TABLES.PDF_TEMPLATES,
                    filter: `hub_company_id=eq.${companyData.companyId}`
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ["pdf-templates", companyData.companyId] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [companyData?.companyId, queryClient]);

    const deleteTemplate = useMutation({
        mutationFn: async (id: string) => {
            if (!companyData?.companyId) throw new Error("Empresa não identificada");
            const { error } = await supabase
                .from(TABLES.PDF_TEMPLATES)
                .delete()
                .eq('id', id)
                .eq('hub_company_id', companyData.companyId);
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
