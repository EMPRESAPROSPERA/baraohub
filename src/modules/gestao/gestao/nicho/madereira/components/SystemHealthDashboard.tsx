import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Progress } from "@/core/ui/library/progress";
import { useSystemHealth } from '@/modules/gestao/gestao/gestao/nicho/madereira/hooks/useSystemHealth';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Database, 
  Users, 
  MessageSquare, 
  Smartphone,
  RefreshCw,
  Download,
  Play,
  Pause
} from 'lucide-react';

/**
 * Dashboard para monitoramento da sa�de do sistema
 */
export const SystemHealthDashboard = () => {
  const {
    systemHealth,
    performanceMetrics,
    isSupabaseConnected,
    systemStatus,
    performanceScore,
    isHealthLoading,
    refreshHealth,
    createBackup,
    forceHealthCheck,
    startMonitoring,
    stopMonitoring,
    isCreatingBackup,
    isForcingHealthCheck
  } = useSystemHealth();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-emerald-500';
      case 'warning': return 'bg-amber-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="h-5 w-5 text-emerald-500" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-amber-500" />;
      case 'critical': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      default: return <Activity className="h-5 w-5 text-muted-foreground dark:text-muted-foreground/70" />;
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600';
    if (score >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  if (isHealthLoading && !systemHealth) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Carregando informa��es do sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Monitoramento do Sistema</h2>
          <p className="text-muted-foreground">
            Acompanhe a sa�de e performance do sistema em tempo real
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshHealth()}
            disabled={isHealthLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isHealthLoading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => createBackup()}
            disabled={isCreatingBackup}
          >
            <Download className="h-4 w-4 mr-2" />
            Backup
          </Button>
        </div>
      </div>

      {/* Status Geral */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon(systemStatus)}
            Status Geral do Sistema
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className={`h-3 w-3 rounded-full ${getStatusColor(systemStatus)}`} />
            <span className="font-medium capitalize">{systemStatus}</span>
            {systemHealth && (
              <Badge variant="outline" className="ml-auto">
                v{systemHealth.version}
              </Badge>
            )}
          </div>
          
          {systemHealth && (
            <div className="mt-4 text-sm text-muted-foreground">
              �ltima verifica��o: {new Date(systemHealth.timestamp).toLocaleString()}
            </div>
          )}
        </CardContent>
      </Card>

      {/* M�tricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <span className="text-sm font-medium">Usu�rios Ativos</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {systemHealth?.active_users || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-green-500" />
              <span className="text-sm font-medium">Conversas</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {systemHealth?.total_conversations || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-purple-500" />
              <span className="text-sm font-medium">Integra��es</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {systemHealth?.active_integrations || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-orange-500" />
              <span className="text-sm font-medium">Conectividade</span>
            </div>
            <p className="text-2xl font-bold mt-2">
              {isSupabaseConnected ? (
                <CheckCircle className="h-6 w-6 text-emerald-500" />
              ) : (
                <AlertTriangle className="h-6 w-6 text-red-500" />
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Score */}
      {performanceMetrics && (
        <Card>
          <CardHeader>
            <CardTitle>Performance do Sistema</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Score Geral</span>
                <span className={`text-sm font-bold ${getPerformanceColor(performanceScore)}`}>
                  {performanceScore}/100
                </span>
              </div>
              <Progress value={performanceScore} className="h-2" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="font-medium">Tempo de Carregamento</span>
                <p className="text-muted-foreground">
                  {(performanceMetrics.pageLoadTime / 1000).toFixed(2)}s
                </p>
              </div>
              <div>
                <span className="font-medium">Resposta da API</span>
                <p className="text-muted-foreground">
                  {performanceMetrics.apiResponseTime.toFixed(0)}ms
                </p>
              </div>
              <div>
                <span className="font-medium">Taxa de Erro</span>
                <p className="text-muted-foreground">
                  {performanceMetrics.errorRate.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alertas */}
      {systemHealth && systemHealth.system_alerts > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <span className="font-medium text-amber-800">
                {systemHealth.system_alerts} alertas n�o lidos
              </span>
            </div>
            <p className="text-sm text-amber-700 mt-1">
              Verifique a se��o de alertas para mais detalhes.
            </p>
          </CardContent>
        </Card>
      )}

      {/* A��es de Controle */}
      <Card>
        <CardHeader>
          <CardTitle>Controles do Sistema</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => forceHealthCheck()}
              disabled={isForcingHealthCheck}
            >
              <Activity className="h-4 w-4 mr-2" />
              For�ar Health Check
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={startMonitoring}
            >
              <Play className="h-4 w-4 mr-2" />
              Iniciar Monitoramento
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={stopMonitoring}
            >
              <Pause className="h-4 w-4 mr-2" />
              Parar Monitoramento
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};