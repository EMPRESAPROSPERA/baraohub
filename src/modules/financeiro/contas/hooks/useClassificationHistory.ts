import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface AuditLogEntry {
  id: string;
  entry_id: string;
  previous_chart_account_id: string | null;
  new_chart_account_id: string;
  changed_by: string;
  changed_at: string;
  source: string;
  metadata: any;
  // Joins
  previous_category_name: string | null;
  new_category_name: string;
  user_name: string | null;
}

export const useClassificationHistory = (entryId: string | null) => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['classification-history', entryId],
    queryFn: async (): Promise<AuditLogEntry[]> => {
      if (!entryId || !companyId) return [];

      // Nota: Buscamos os logs garantindo que o lançamento pertença à empresa atual (via join implícito na segurança da view ou query)
      const { data, error } = await supabase
        .from('classification_audit_logs')
        .select(`
          id,
          entry_id,
          previous_chart_account_id,
          new_chart_account_id,
          changed_by,
          changed_at,
          source,
          metadata,
          prev:chart_of_accounts!previous_chart_account_id(name),
          new:chart_of_accounts!new_chart_account_id(name),
          profiles:profiles!changed_by(display_name)
        `)
        .eq('entry_id', entryId)
        .order('changed_at', { ascending: false });

      if (error) throw error;

      return (data || []).map((log: any) => ({
        id: log.id,
        entry_id: log.entry_id,
        previous_chart_account_id: log.previous_chart_account_id,
        new_chart_account_id: log.new_chart_account_id,
        changed_by: log.changed_by,
        changed_at: log.changed_at,
        source: log.source,
        metadata: log.metadata,
        previous_category_name: log.prev?.name || 'Sem Categoria',
        new_category_name: log.new?.name || 'Desconhecida',
        user_name: log.profiles?.display_name || 'Sistema'
      }));
    },
    enabled: !!entryId && !!companyId,
  });
};
