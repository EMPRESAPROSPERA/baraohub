
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { BarChart3, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useBIReports, useManagementIndicators } from '@/modules/gestao/gestao/gestao/nicho/madereira/hooks/useManagement';

const reportTypeLabels = {
  financial: 'Financeiro',
  commercial: 'Comercial',
  operational: 'Operacional',
  strategic: 'Estratégico',
};

const reportTypeColors = {
  financial: 'bg-green-500',
  commercial: 'bg-blue-500',
  operational: 'bg-orange-500',
  strategic: 'bg-purple-500',
};

const indicatorStatusColors = {
  critical: 'bg-red-500',
  warning: 'bg-yellow-500',
  normal: 'bg-blue-500',
  excellent: 'bg-green-500',
};

const indicatorStatusLabels = {
  critical: 'Crítico',
  warning: 'Atenção',
  normal: 'Normal',
  excellent: 'Excelente',
};

export const BIOverview = () => {
  const { data: reports, isLoading: reportsLoading } = useBIReports();
  const { data: indicators, isLoading: indicatorsLoading } = useManagementIndicators();

  if (reportsLoading || indicatorsLoading) {
    return <div className="flex justify-center p-8">Carregando dados...</div>;
  }

  const activeReports = reports?.filter(r => r.is_active) || [];
  const criticalIndicators = indicators?.filter(i => i.status === 'critical') || [];

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Relatórios Ativos</p>
                <p className="text-2xl font-bold">{activeReports.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Indicadores</p>
                <p className="text-2xl font-bold">{indicators?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Críticos</p>
                <p className="text-2xl font-bold">{criticalIndicators.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Meta Atingida</p>
                <p className="text-2xl font-bold">85%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Relatórios */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Relatórios BI
            </CardTitle>
            <Button>Novo Relatório</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reports?.map((report) => (
              <Card key={report.id} className="relative">
                <div className={`absolute top-0 left-0 right-0 h-1 ${reportTypeColors[report.report_type]} rounded-t`} />
                
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{report.report_name}</CardTitle>
                    {report.is_active ? (
                      <Badge className="bg-green-500 text-white">Ativo</Badge>
                    ) : (
                      <Badge variant="secondary">Inativo</Badge>
                    )}
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  {report.description && (
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 line-clamp-2">
                      {report.description}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">
                      {reportTypeLabels[report.report_type]}
                    </Badge>
                    
                    {report.schedule_frequency && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground dark:text-muted-foreground/70">
                        <Clock className="h-3 w-3" />
                        {report.schedule_frequency}
                      </div>
                    )}
                  </div>
                  
                  {report.last_generated && (
                    <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                      Última execução: {new Date(report.last_generated).toLocaleString('pt-BR')}
                    </p>
                  )}
                  
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1">
                      Visualizar
                    </Button>
                    <Button size="sm" variant="outline">
                      Executar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {!reports?.length && (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-muted-foreground dark:text-muted-foreground/70">Nenhum relatório BI encontrado</p>
              <Button className="mt-4">Criar Primeiro Relatório</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Indicadores */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Indicadores de Gestão
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {indicators?.map((indicator) => (
              <Card key={indicator.id}>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm">{indicator.indicator_name}</h4>
                      <Badge className={`${indicatorStatusColors[indicator.status]} text-white text-xs`}>
                        {indicatorStatusLabels[indicator.status]}
                      </Badge>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Atual:</span>
                        <span className="font-semibold">
                          {indicator.current_value} {indicator.unit}
                        </span>
                      </div>
                      
                      {indicator.target_value && (
                        <div className="flex justify-between text-sm text-muted-foreground dark:text-muted-foreground/70">
                          <span>Meta:</span>
                          <span>{indicator.target_value} {indicator.unit}</span>
                        </div>
                      )}
                    </div>
                    
                    <Badge variant="outline" className="w-full justify-center">
                      {indicator.category}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {!indicators?.length && (
            <div className="text-center py-8">
              <TrendingUp className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <p className="text-muted-foreground dark:text-muted-foreground/70">Nenhum indicador configurado</p>
              <Button className="mt-4">Criar Primeiro Indicador</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
