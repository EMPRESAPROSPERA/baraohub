import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Calendar, DollarSign, TrendingDown, TrendingUp, UserCheck } from 'lucide-react';
import { usePartnerPerformance } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartners';

interface PartnerPerformanceMetricsProps {
  partnerId?: string;
}

export const PartnerPerformanceMetrics: React.FC<PartnerPerformanceMetricsProps> = ({ partnerId }) => {
  const { data: performance, isLoading } = usePartnerPerformance(partnerId);

  if (isLoading) {
    return <div className="flex justify-center p-8">Carregando métricas...</div>;
  }

  const currentMonth = performance?.[0];
  const previousMonth = performance?.[1];

  const calculateTrend = (current: number, previous: number) => {
    if (!previous) return { value: 0, isPositive: true };
    const change = ((current - previous) / previous) * 100;
    return { value: Math.abs(change), isPositive: change >= 0 };
  };

  const dealsTrend = calculateTrend(
    currentMonth?.deals_referred || 0,
    previousMonth?.deals_referred || 0
  );

  const conversionTrend = calculateTrend(
    currentMonth?.deals_converted || 0,
    previousMonth?.deals_converted || 0
  );

  const revenueTrend = calculateTrend(
    currentMonth?.total_revenue || 0,
    previousMonth?.total_revenue || 0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium mp-text-soft">Negócios Indicados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">{currentMonth?.deals_referred || 0}</div>
              <div className="flex items-center gap-1">
                {dealsTrend.isPositive ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span className={`text-sm ${dealsTrend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                  {dealsTrend.value.toFixed(1)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium mp-text-soft">Taxa de Conversão</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">
                {currentMonth?.deals_referred && currentMonth.deals_referred > 0
                  ? Math.round((currentMonth.deals_converted / currentMonth.deals_referred) * 100)
                  : 0}%
              </div>
              <div className="flex items-center gap-1">
                {conversionTrend.isPositive ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span className={`text-sm ${conversionTrend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                  {conversionTrend.value.toFixed(1)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium mp-text-soft">Receita Gerada</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">
                R$ {((currentMonth?.total_revenue || 0) / 1000).toFixed(0)}k
              </div>
              <div className="flex items-center gap-1">
                {revenueTrend.isPositive ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
                <span className={`text-sm ${revenueTrend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
                  {revenueTrend.value.toFixed(1)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium mp-text-soft">Comissão Mês</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">
                R$ {((currentMonth?.commission_earned || 0) / 1000).toFixed(1)}k
              </div>
              <Badge 
                variant={currentMonth?.performance_score && currentMonth.performance_score > 0.8 ? "default" : "secondary"}
                className="mp-gradient-button text-xs"
              >
                Score: {((currentMonth?.performance_score || 0) * 100).toFixed(0)}%
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Histórico Mensal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Histórico de Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {performance?.slice(0, 6).map((month) => (
              <div key={`${month.year}-${month.month}`} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="text-sm font-medium">
                    {new Date(month.year, month.month - 1).toLocaleDateString('pt-BR', { 
                      month: 'long', 
                      year: 'numeric' 
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 mp-text-soft" />
                    <span className="text-sm">{month.deals_converted}/{month.deals_referred}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <DollarSign className="h-4 w-4 mp-text-soft" />
                    <span className="text-sm font-medium">
                      R$ {((month.total_revenue || 0) / 1000).toFixed(0)}k
                    </span>
                  </div>
                  <Badge variant="outline">
                    {((month.performance_score || 0) * 100).toFixed(0)}%
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};