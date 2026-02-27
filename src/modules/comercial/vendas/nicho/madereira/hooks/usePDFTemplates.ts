import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useEffect } from "react";
import type { PDFTemplate } from "@/core/modules/pdf-designer/utils/PDFRendererEngine";
import { TABLES } from "@/core/utils/supabase-tables";

export interface SmartTemplateContent {
    type: 'doc';
    attrs?: Record<string, unknown>;
    content: unknown[];
}

export type TemplateType = 'canvas' | 'smart';

export interface DBTemplate {
    id: string;
    name: string;
    description: string;
    content: PDFTemplate | SmartTemplateContent;
    type?: TemplateType; // Optional for backward compatibility (default 'canvas')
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
                .from(TABLES.PDF_TEMPLATES || 'vw_mod_comercial_pdf_templates')
                .select('*')
                .eq('hub_company_id', companyData.companyId)
                .order('created_at', { ascending: false });
             
             return (data || []).map((row: unknown) => {
                 const type = (row.content as unknown)?._meta_type || 'canvas'; 
                 return {
                     ...row,
                     type: type === 'smart' ? 'smart' : 'canvas'
                 };
             }) as DBTemplate[];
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

    const saveTemplate = useMutation({
        mutationFn: async (template: Partial<DBTemplate>) => {
            if (!companyData?.companyId) throw new Error("Empresa não identificada");
            
            const content = {
                ...(template.content as unknown as Record<string, unknown> || {}),
                _meta_type: template.type || 'smart'
            };

            // Remove 'type' and 'created_at' if they exist in the incoming template object
            // to avoid sending them to Supabase (columns don't exist or shouldn't be updated)
            const { type, created_at, ...templateFields } = template as unknown;

            const payload = {
                ...templateFields,
                content,
                hub_company_id: companyData.companyId,
                updated_at: new Date().toISOString()
            };

            const { data, error } = await supabase
                .from(TABLES.PDF_TEMPLATES)
                .upsert(payload)
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["pdf-templates"] });
        }
    });

    return {
        templates,
        isLoading,
        deleteTemplate,
        saveTemplate
    };
}
