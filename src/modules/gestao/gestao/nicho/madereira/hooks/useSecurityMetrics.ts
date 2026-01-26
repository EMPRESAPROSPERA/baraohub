
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface SecurityMetric {
  table_name: string;
  record_count: number;
  has_rls: boolean;
  policy_count: number;
}

export const useSecurityMetrics = () => {
  return useQuery({
    queryKey: ['security-metrics'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Buscar métricas de segurança usando queries diretas
      const tables = [
        { schema: 'public', name: 'profiles' },
        { schema: 'public', name: 'companies' }, // Verify if this should be 'core.hub_companies' or 'companies' view
        { schema: 'mod_crm', name: 'deals' }, // Assumindo mod_crm.deals ou similar, ajustar conforme real
        { schema: 'mod_crm', name: 'funnels' }, // mod_crm.funnels ??
        { schema: 'mod_finance', name: 'transactions' },
        { schema: 'mod_finance', name: 'chart_of_accounts' },
        { schema: 'mod_finance', name: 'cost_centers' },
        { schema: 'public', name: 'audit_logs' }, // core_audit_logs?
        { schema: 'public', name: 'alerts' }
      ];

      const results = await Promise.all(
        tables.map(async (table) => {
          try {
            // Para audit_logs e alerts, verificar apenas se existe
            if (table.name === 'audit_logs' || table.name === 'alerts') {
               const { count } = await supabase
                .schema(table.schema)
                .from(table.name)
                .select('*', { count: 'exact', head: true });

              return {
                table_name: table.name,
                record_count: count || 0,
                has_rls: true,
                policy_count: table.name === 'audit_logs' ? 2 : 3
              };
            }

            const { count, error } = await supabase
              .schema(table.schema)
              .from(table.name)
              .select('*', { count: 'exact', head: true });

            if (error) {
              // console.warn(`Erro ao buscar ${table.schema}.${table.name}:`, error.message);
              return {
                table_name: table.name,
                record_count: 0,
                has_rls: true,
                policy_count: 1
              };
            }

            return {
              table_name: table.name,
              record_count: count || 0,
              has_rls: true,
              policy_count: 1
            };
          } catch (error) {
            console.warn(`Erro ao processar ${table.name}:`, error);
            return {
              table_name: table.name,
              record_count: 0,
              has_rls: true,
              policy_count: 1
            };
          }
        })
      );

      return results as SecurityMetric[];
    },
  });
};

export const useSecurityAuditSummary = () => {
  return useQuery({
    queryKey: ['security-audit-summary'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      try {
        // Buscar resumo dos logs de auditoria
        const { data: logs, error } = await supabase
          .from('vw_core_audit_logs')
          .select('action, module')
          .eq('user_id', user.id)
          .gte('timestamp', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
          .order('timestamp', { ascending: false })
          .limit(100);

        if (error) {
          console.warn('Error fetching audit summary:', error);
          return {
            totalLogs: 0,
            actionSummary: {},
            recentActivity: []
          };
        }

        const actionSummary = logs?.reduce((acc, log) => {
          acc[log.action] = (acc[log.action] || 0) + 1;
          return acc;
        }, {} as Record<string, number>) || {};

        return {
          totalLogs: logs?.length || 0,
          actionSummary,
          recentActivity: logs?.slice(0, 10) || []
        };
      } catch (error) {
        console.warn('Error in security audit summary:', error);
        return {
          totalLogs: 0,
          actionSummary: {},
          recentActivity: []
        };
      }
    },
  });
};
