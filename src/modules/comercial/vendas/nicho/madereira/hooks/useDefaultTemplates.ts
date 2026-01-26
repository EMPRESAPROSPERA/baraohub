import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export interface DefaultTemplates {
    system?: string;
    quote?: string;
    order?: string;
}

const SETTINGS_KEY = 'pdf_default_templates';

export function useDefaultTemplates() {
    const { data: companyData } = useCompanyScope();
    const queryClient = useQueryClient();

    const { data: defaultTemplates = {} as DefaultTemplates, isLoading } = useQuery({
        queryKey: ["pdf-default-templates", companyData?.companyId],
        queryFn: async () => {
            if (!companyData?.companyId) return {};

            const { data, error } = await supabase
                .from('vw_core_settings')
                .select('value')
                .eq('key', SETTINGS_KEY)
                .maybeSingle();

            if (error) return {};
            
            // The value is stored as an object where keys are company IDs
            const allDefaults = data?.value as Record<string, DefaultTemplates> || {};
            return allDefaults[companyData.companyId] || {};
        },
        enabled: !!companyData?.companyId
    });

    const updateDefault = useMutation({
        mutationFn: async ({ type, templateId }: { type: keyof DefaultTemplates, templateId: string | null }) => {
            if (!companyData?.companyId) throw new Error("Empresa não identificada");

            // Fetch current settings first
            const { data: existing } = await supabase
                .from('vw_core_settings')
                .select('value')
                .eq('key', SETTINGS_KEY)
                .maybeSingle();

            const allDefaults = existing?.value as Record<string, DefaultTemplates> || {};
            const companyDefaults = allDefaults[companyData.companyId] || {};

            if (templateId === null) {
                delete companyDefaults[type];
            } else {
                companyDefaults[type] = templateId;
            }

            allDefaults[companyData.companyId] = companyDefaults;

            const { error } = await supabase
                .from('vw_core_settings')
                .upsert({
                    key: SETTINGS_KEY,
                    value: allDefaults,
                    category: 'pdf_templates',
                    updated_at: new Date().toISOString()
                }, { onConflict: 'key' });

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["pdf-default-templates", companyData?.companyId] });
        }
    });

    return {
        defaultTemplates,
        isLoading,
        updateDefault
    };
}
