import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

export const useBaseMaterialId = (name: string, companyId?: string | null) => {
    return useQuery({
        queryKey: ['base-material-id', name, companyId],
        queryFn: async () => {
             if (!companyId) return null;
             
             const { data, error } = await supabase
                .from(TABLES.STOCK_MATERIALS)
                .select('id')
                .eq('hub_company_id', companyId)
                .eq('name', name)
                .single();
                
             if (error) {
                 console.error(`Error resolving base material id for ${name}:`, error);
                 return null;
             }
             
             return data?.id ?? null;
        },
        enabled: !!companyId && !!name,
        staleTime: Infinity, // ID de material canônico raramente muda em runtime
    });
};
