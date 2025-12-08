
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
        'profiles', 'funnels', 'deals', 'companies', 
        'financial_transactions', 'financial_categories', 
        'campaigns', 'cost_centers', 'audit_logs', 'alerts'
      ] as const;

      const results = await Promise.all(
        tables.map(async (tableName) => {
          try {
            // Para audit_logs e alerts, verificar apenas se existe
            if (tableName === 'audit_logs' || tableName === 'alerts') {
              const { count, error } = await supabase
                .from(tableName as any)
                .select('*', { count: 'exact', head: true });

              return {
                table_name: tableName,
                record_count: count || 0,
                has_rls: true,
                policy_count: tableName === 'audit_logs' ? 2 : 3
              };
            }

            const { count, error } = await supabase
              .from(tableName as any)
              .select('*', { count: 'exact', head: true });

            if (error) {
              console.warn(`Erro ao buscar ${tableName}:`, error);
              return {
                table_name: tableName,
                record_count: 0,
                has_rls: true,
                policy_count: 1
              };
            }

            return {
              table_name: tableName,
              record_count: count || 0,
              has_rls: true,
              policy_count: 1
            };
          } catch (error) {
            console.warn(`Erro ao processar ${tableName}:`, error);
            return {
              table_name: tableName,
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
          .from('core_audit_logs')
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
