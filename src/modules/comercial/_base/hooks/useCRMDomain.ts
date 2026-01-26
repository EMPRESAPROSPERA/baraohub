import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";

export interface CRMPriority {
  id: string;
  code: string;
  label: string;
  color: string;
  sla_hours: number | null;
  sort_order: number;
}

export interface CRMLeadSource {
  id: string;
  code: string;
  name: string;
}

export const useCRMPriorities = () => {
  return useQuery({
    queryKey: ['crm-priorities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CRM_PRIORITIES)
        .select('*')
        .order('sort_order', { ascending: true });
      
      if (error) throw error;
      return data as CRMPriority[];
    },
    staleTime: 1000 * 60 * 60, // 1 hour (rarely changes)
  });
};

export const useCRMLeadSources = () => {
  return useQuery({
    queryKey: ['crm-lead-sources'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CRM_LEAD_SOURCES)
        .select('*')
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data as CRMLeadSource[];
    },
    staleTime: 1000 * 60 * 60,
  });
};
