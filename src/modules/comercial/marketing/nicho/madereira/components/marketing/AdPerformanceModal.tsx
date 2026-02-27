
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  Activity, 
  BarChart3, 
  Calendar, 
  DollarSign, 
  Eye, 
  MousePointer,
  RefreshCw,
  Target,
  TrendingUp,
  Users,
  Zap
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getColorValue } from '@/modules/comercial/crm/utils/colorMappings';

interface AdPerformanceModalProps {
  creativeId: string;
  onClose: () => void;
}

export function AdPerformanceModal({ creativeId, onClose }: AdPerformanceModalProps) {
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Buscar dados do criativo
  const { data: creative } = useQuery({
    queryKey: ['campaign-creative', creativeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campaign_creatives')
        .select('*')
        .eq('id', creativeId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Dados mockados para performance (em produção, viriam da API do Meta)
  const performanceData = {
    impressions: 125430,
    clicks: 8765,
    ctr: 6.99,
    cpc: 0.87,
    spend: 7625.43,
    conversions: 234,
    cpa: 32.58,
    reach: 89234,
    frequency: 1.4,
    engagement_rate: 4.2
  };

  const chartData = [
    { date: '2024-01-15', impressions: 12543, clicks: 876, spend: 762.54 },
    { date: '2024-01-16', impressions: 15432, clicks: 1234, spend: 1075.32 },
    { date: '2024-01-17', impressions: 18765, clicks: 1567, spend: 1364.89 },
    { date: '2024-01-18', impressions: 21098, clicks: 1876, spend: 1632.45 },
    { date: '2024-01-19', impressions: 19876, clicks: 1654, spend: 1438.67 },
    { date: '2024-01-20', impressions: 17543, clicks: 1432, spend: 1245.78 },
    { date: '2024-01-21', impressions: 20321, clicks: 1789, spend: 1556.34 }
  ];

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simular refresh de dados
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsRefreshing(false);
  };

  const MetricCard = ({ title, value, change, icon: Icon, color = "text-primary" }: unknown) => (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {change && (
              <div className={`flex items-center text-sm ${change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                <TrendingUp className="h-3 w-3 mr-1" />
                {change > 0 ? '+' : ''}{change}%
              </div>
            )}
          </div>
          <Icon className={`h-8 w-8 ${color}`} />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Performance do Anúncio
            {creative && (
              <Badge variant="outline" className="ml-2">
                {creative.ad_name}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Controles */}
          <div className="flex justify-between items-center">
            <div className="flex gap-2">
              <Button
                variant={selectedPeriod === '7d' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod('7d')}
              >
                7 dias
              </Button>
              <Button
                variant={selectedPeriod === '30d' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod('30d')}
              >
                30 dias
              </Button>
              <Button
                variant={selectedPeriod === '90d' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedPeriod('90d')}
              >
                90 dias
              </Button>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>

          {/* Métricas principais */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              title="Impressões"
              value={performanceData.impressions.toLocaleString()}
              change={12.5}
              icon={Eye}
              color="text-blue-600"
            />
            <MetricCard
              title="Cliques"
              value={performanceData.clicks.toLocaleString()}
              change={8.3}
              icon={MousePointer}
              color="text-green-600"
            />
            <MetricCard
              title="CTR"
              value={`${performanceData.ctr}%`}
              change={-2.1}
              icon={Target}
              color="text-orange-600"
            />
            <MetricCard
              title="Gasto"
              value={`R$ ${performanceData.spend.toFixed(2)}`}
              change={15.7}
              icon={DollarSign}
              color="text-purple-600"
            />
          </div>

          {/* Métricas secundárias */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <MetricCard
              title="CPC"
              value={`R$ ${performanceData.cpc.toFixed(2)}`}
              change={-5.2}
              icon={MousePointer}
            />
            <MetricCard
              title="Conversões"
              value={performanceData.conversions.toLocaleString()}
              change={22.1}
              icon={Zap}
            />
            <MetricCard
              title="CPA"
              value={`R$ ${performanceData.cpa.toFixed(2)}`}
              change={-8.5}
              icon={Target}
            />
          </div>

          {/* Gráficos */}
          <Tabs defaultValue="timeline" className="w-full">
            <TabsList>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="comparison">Comparação</TabsTrigger>
              <TabsTrigger value="demographics">Demografia</TabsTrigger>
            </TabsList>
            
            <TabsContent value="timeline" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Performance ao Longo do Tempo</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="impressions" stroke={getColorValue('--color-primary')} strokeWidth={2} />
                      <Line type="monotone" dataKey="clicks" stroke={getColorValue('--color-success')} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="comparison" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Comparação de Métricas</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="impressions" fill={getColorValue('--color-primary')} />
                      <Bar dataKey="clicks" fill={getColorValue('--color-success')} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="demographics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Dados Demográficos</CardTitle>
                  <CardDescription>
                    Informações sobre o público alcançado
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold mb-2">Alcance</h4>
                      <p className="text-2xl font-bold text-blue-600">
                        {performanceData.reach.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2">Frequência</h4>
                      <p className="text-2xl font-bold text-green-600">
                        {performanceData.frequency}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Insights e Recomendações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-900">Performance Positiva</p>
                    <p className="text-sm text-blue-700">
                      O CTR está 15% acima da média da categoria. Continue investindo neste criativo.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-3 bg-orange-50 rounded-lg">
                  <Target className="h-5 w-5 text-orange-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-orange-900">Oportunidade de Otimização</p>
                    <p className="text-sm text-orange-700">
                      O CPC pode ser reduzido ajustando o público-alvo. Considere segmentar por idade.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
