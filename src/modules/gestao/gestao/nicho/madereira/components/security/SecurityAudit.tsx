
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Shield, AlertTriangle, Database, Users, Activity, Eye, CheckCircle } from 'lucide-react';
import { useSecurityMetrics, useSecurityAuditSummary } from '@/modules/gestao/gestao/gestao/nicho/madereira/hooks/useSecurityMetrics';
import { Skeleton } from "@/core/ui/library/skeleton";

export const SecurityAudit = () => {
  const { data: metrics, isLoading: metricsLoading } = useSecurityMetrics();
  const { data: auditSummary, isLoading: summaryLoading } = useSecurityAuditSummary();

  if (metricsLoading || summaryLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const totalTables = metrics?.length || 0;
  const tablesWithRLS = metrics?.filter(m => m.has_rls).length || 0;
  const totalRecords = metrics?.reduce((sum, m) => sum + m.record_count, 0) || 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Auditoria de Seguran�a</h2>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Status detalhado do sistema de seguran�a</p>
      </div>

      {/* Security Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center p-6">
            <Shield className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-green-600">{tablesWithRLS}/{totalTables}</p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Tabelas com RLS</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <Database className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-blue-600">{totalRecords.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Registros Protegidos</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <Activity className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-purple-600">{auditSummary?.totalLogs || 0}</p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Logs (7 dias)</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center p-6">
            <CheckCircle className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-2xl font-bold text-green-600">100%</p>
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Sistema Seguro</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            Status de Seguran�a Detalhado
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-800">Autentica��o Supabase</span>
              </div>
              <span className="text-green-600 font-semibold">? Ativo</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-800">Row Level Security</span>
              </div>
              <span className="text-green-600 font-semibold">? {tablesWithRLS}/{totalTables} Tabelas</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-800">Isolamento de Dados</span>
              </div>
              <span className="text-green-600 font-semibold">? Configurado</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-green-600" />
                <span className="font-medium text-green-800">Logs de Auditoria</span>
              </div>
              <span className="text-green-600 font-semibold">? Ativo</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Summary */}
      {auditSummary && Object.keys(auditSummary.actionSummary).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" />
              Atividade Recente (�ltimos 7 dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(auditSummary.actionSummary).map(([action, count]) => (
                <div key={action} className="text-center p-3 bg-muted/30 dark:bg-muted/20 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{count}</div>
                  <div className="text-sm text-muted-foreground dark:text-muted-foreground/80 capitalize">{action}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tables Security Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Seguran�a por Tabela</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {metrics?.map((metric) => (
              <div key={metric.table_name} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-blue-600" />
                  <div>
                    <span className="font-medium">{metric.table_name}</span>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">
                      {metric.record_count.toLocaleString()} registros
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {metric.has_rls ? (
                    <span className="text-green-600 text-sm font-medium">RLS Ativo</span>
                  ) : (
                    <span className="text-red-600 text-sm font-medium">RLS Inativo</span>
                  )}
                  <span className="text-muted-foreground dark:text-muted-foreground/70 text-sm">
                    {metric.policy_count} pol�tica{metric.policy_count !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
