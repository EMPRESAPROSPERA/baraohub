
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Label } from "@/core/ui/library/label";
import { 
  AlertCircle, 
  Calendar, 
  CheckCircle, 
  DollarSign, 
  ExternalLink, 
  Eye,
  MousePointer,
  RefreshCw,
  TrendingUp,
  Users
} from 'lucide-react';
import { useCreativeInsights, useCreativeSyncLogs, useSyncCreativeFromMeta } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCampaignCreatives';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface CreativePerformanceModalProps {
  creativeId: string;
  onClose: () => void;
}

export function CreativePerformanceModal({ 
  creativeId, 
  onClose 
}: CreativePerformanceModalProps) {
  const [dateRange, setDateRange] = useState({
    start: format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  const { data: insights, isLoading: insightsLoading, refetch: refetchInsights } = useCreativeInsights(creativeId, dateRange);
  const { data: syncLogs, isLoading: logsLoading } = useCreativeSyncLogs(creativeId);
  const syncFromMeta = useSyncCreativeFromMeta();

  const handleSyncFromMeta = async () => {
    try {
      await syncFromMeta.mutateAsync(creativeId);
      refetchInsights();
    } catch (error) {
      console.error('Erro ao sincronizar:', error);
    }
  };

  // Calcular métricas totais
  const totalMetrics = insights?.reduce((acc, insight) => {
    acc.impressions += insight.impressions || 0;
    acc.clicks += insight.clicks || 0;
    acc.spend += Number(insight.cost) || 0;
    acc.conversions += insight.leads || 0;
    return acc;
  }, {
    impressions: 0,
    clicks: 0,
    spend: 0,
    conversions: 0
  }) || { impressions: 0, clicks: 0, spend: 0, conversions: 0 };

  const ctr = totalMetrics.impressions > 0 ? (totalMetrics.clicks / totalMetrics.impressions * 100) : 0;
  const cpc = totalMetrics.clicks > 0 ? (totalMetrics.spend / totalMetrics.clicks) : 0;
  const costPerConversion = totalMetrics.conversions > 0 ? (totalMetrics.spend / totalMetrics.conversions) : 0;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Performance do Criativo
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header com controles */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="start-date">De:</Label>
                <input
                  id="start-date"
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="border rounded px-2 py-1"
                />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="end-date">Até:</Label>
                <input
                  id="end-date"
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="border rounded px-2 py-1"
                />
              </div>
            </div>
            
            <Button 
              onClick={handleSyncFromMeta} 
              disabled={syncFromMeta.isPending}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Sincronizar Meta
            </Button>
          </div>

          {/* Métricas principais */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Eye className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium">Impressões</span>
                </div>
                <p className="text-2xl font-bold">{totalMetrics.impressions.toLocaleString()}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <MousePointer className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium">Cliques</span>
                </div>
                <p className="text-2xl font-bold">{totalMetrics.clicks.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">CTR: {ctr.toFixed(2)}%</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium">Investimento</span>
                </div>
                <p className="text-2xl font-bold">R$ {totalMetrics.spend.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">CPC: R$ {cpc.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4 text-purple-600" />
                  <span className="text-sm font-medium">Conversões</span>
                </div>
                <p className="text-2xl font-bold">{totalMetrics.conversions}</p>
                <p className="text-xs text-muted-foreground">
                  Custo: R$ {costPerConversion.toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Tabs com detalhes */}
          <Tabs defaultValue="performance" className="w-full">
            <TabsList>
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="sync-logs">Logs de Sincronização</TabsTrigger>
            </TabsList>
            
            <TabsContent value="performance" className="space-y-6">
              {/* Gráfico de Performance */}
              {insights && insights.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Evolução da Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={insights}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tickFormatter={(value) => format(new Date(value), 'dd/MM', { locale: ptBR })}
                        />
                        <YAxis />
                        <Tooltip 
                          labelFormatter={(value) => format(new Date(value), 'dd/MM/yyyy', { locale: ptBR })}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="impressions" 
                          stroke="#3B82F6" 
                          name="Impressões"
                        />
                        <Line 
                          type="monotone" 
                          dataKey="clicks" 
                          stroke="#10B981" 
                          name="Cliques"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-8">
                    <div className="text-center">
                      <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">Nenhum dado de performance encontrado</p>
                      <Button 
                        onClick={handleSyncFromMeta} 
                        className="mt-2 gap-2"
                        variant="outline"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Sincronizar do Meta
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="sync-logs" className="space-y-4">
              {syncLogs && syncLogs.length > 0 ? (
                <div className="space-y-3">
                  {syncLogs.map((log) => (
                    <Card key={log.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {log.status === 'success' ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-red-600" />
                            )}
                            <div>
                              <p className="font-medium">
                                Sincronização {log.sync_type}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {log.metrics_synced} métricas • 
                                {log.sync_duration_ms}ms • 
                                {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                              </p>
                            </div>
                          </div>
                          <Badge 
                            variant={log.status === 'success' ? 'default' : 'destructive'}
                          >
                            {log.status}
                          </Badge>
                        </div>
                        {log.error_message && (
                          <p className="text-sm text-red-600 mt-2">{log.error_message}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-8">
                    <div className="text-center">
                      <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">Nenhum log de sincronização encontrado</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
