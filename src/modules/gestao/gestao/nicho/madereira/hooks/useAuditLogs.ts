
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useToast } from "@/core/ui/hooks/useToast";

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  module: string;
  table_name?: string;
  record_id?: string;
  old_values?: unknown;
  new_values?: unknown;
  metadata?: unknown;
  timestamp: string;
  ip_address?: string;
  user_agent?: string;
}

export const useAuditLogs = (limit: number = 100) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['audit-logs', user?.id, limit],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.AUDIT_LOGS)
        .select('*')
        .eq('user_id', user.id)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching audit logs:', error);
        throw error;
      }

      return (data || []) as AuditLog[];
    },
    enabled: !!user,
  });
};

export const useLogAuditAction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: {
      action: string;
      module: string;
      table_name?: string;
      record_id?: string;
      old_values?: unknown;
      new_values?: unknown;
      metadata?: unknown;
    }) => {
      const { data, error } = await supabase.rpc('log_audit_action', {
        p_action: params.action,
        p_module: params.module,
        p_table_name: params.table_name,
        p_record_id: params.record_id,
        p_old_values: params.old_values,
        p_new_values: params.new_values,
        p_metadata: params.metadata
      });

      if (error) {
        console.error('Error logging audit action:', error);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
    onError: (error: unknown) => {
      console.error('Failed to log audit action:', error);
      toast({
        title: "Erro",
        description: "Falha ao registrar ação de auditoria",
        variant: "destructive",
      });
    },
  });
};

export const useAuditLogsByModule = (module: string) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['audit-logs', 'module', module, user?.id],
    queryFn: async () => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from(TABLES.AUDIT_LOGS)
        .select('*')
        .eq('user_id', user.id)
        .eq('module', module)
        .order('timestamp', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching audit logs by module:', error);
        throw error;
      }

      return (data || []) as AuditLog[];
    },
    enabled: !!user && !!module,
  });
};
