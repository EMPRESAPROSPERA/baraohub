/**
 * Indicadores - Página principal do módulo de Indicadores
 * Adaptado para o design system do Baron Hub e padrão hub_company_id
 */

import React, { useState, useEffect } from 'react';
import { useIndicadoresData } from '../hooks/useIndicadoresData';
import { IndicadoresFilters as IndicadoresFiltersComponent } from '../components/indicadores/IndicadoresFilters';
import { KpiCard } from '../components/indicadores/KpiCard';
import { ChannelBreakdown } from '../components/indicadores/ChannelBreakdown';
import { DonutSources } from '../components/indicadores/DonutSources';
import { TimeSeries } from '../components/indicadores/TimeSeries';
import { TasksBar } from '../components/indicadores/TasksBar';
import { ValueCard } from '../components/indicadores/ValueCard';
import { DrawerList } from '../components/indicadores/DrawerList';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Skeleton } from '@/core/ui/library/skeleton';
import { 
  MessageSquare, 
  Users, 
  Clock, 
  TrendingUp, 
  Target, 
  CheckCircle,
  XCircle,
  FileText,
  DollarSign,
  AlertCircle,
  Settings,
  Kanban,
  MessageCircle,
  Megaphone,
  PauseCircle,
  PlayCircle
} from 'lucide-react';
import { startOfDay, endOfDay } from 'date-fns';

export interface IndicadoresFiltersType {
  dateFrom: Date;
  dateTo: Date;
  period: 'hoje' | 'ontem' | 'semana' | 'mes' | 'periodo' | 'todos';
  owners: string[];
}

export default function Indicadores() {
  const [filters, setFilters] = useState<IndicadoresFiltersType>({
    dateFrom: startOfDay(new Date()),
    dateTo: endOfDay(new Date()),
    period: 'hoje',
    owners: []
  });

  const [selectedDrawer, setSelectedDrawer] = useState<{
    type: string;
    title: string;
    isOpen: boolean;
  }>({
    type: '',
    title: '',
    isOpen: false
  });

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const { 
    data, 
    isLoading: loading, 
    error, 
    refetch 
  } = useIndicadoresData(filters);

  // Auto-refresh a cada 60 segundos
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      refetch();
      setLastUpdate(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, [autoRefresh, refetch]);

  const handleCardClick = (type: string, title: string) => {
    setSelectedDrawer({
      type,
      title,
      isOpen: true
    });
  };

  const formatLastUpdate = (date: Date) => {
    return date.toLocaleString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Ações do header
  const headerActions = (
    <div className="flex items-center gap-2">
      {/* Auto-refresh com visual melhorado */}
      <Button
        variant={autoRefresh ? "default" : "outline"}
        size="sm"
        className={`h-8 px-3 ${autoRefresh ? 'bg-green-600 hover:bg-green-700' : ''}`}
        onClick={() => setAutoRefresh(!autoRefresh)}
      >
        {autoRefresh ? (
          <>
            <PlayCircle className="w-4 h-4 mr-2" />
            <span className="text-xs font-medium">Auto-Refresh</span>
          </>
        ) : (
          <>
            <PauseCircle className="w-4 h-4 mr-2" />
            <span className="text-xs font-medium">Pausado</span>
          </>
        )}
      </Button>
      
      {/* Botão manual de refresh */}
      <Button 
        variant="outline" 
        size="sm"
        className="h-8 px-3"
        onClick={() => {
          refetch();
          setLastUpdate(new Date());
        }}
      >
        <Settings className="w-4 h-4 mr-2" />
        <span className="text-xs font-medium">Atualizar</span>
      </Button>
    </div>
  );

  // Descrição do header (depende de lastUpdate)
  const headerDescription = `Última atualização: ${formatLastUpdate(lastUpdate)}`;

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-slate-50 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-slate-200/60">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-slate-200/60 bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Indicadores - Corretora
            </h1>
            <p className="text-sm text-slate-600">
              {headerDescription}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-slate-200/60 bg-white/50">
        <IndicadoresFiltersComponent
          filters={filters}
          onFiltersChange={setFilters}
        />
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {loading && !data ? (
          <IndicadoresSkeletonContent />
        ) : (
          <div className="space-y-4">
            {/* Grid de KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-4">
              {/* Mensagens Recebidas */}
              <KpiCard
                title="MENSAGENS RECEBIDAS"
                value={data?.mensagensRecebidas?.total || 0}
                subtitle="ontem"
                trend={data?.mensagensRecebidas?.trend ? {
                  value: data.mensagensRecebidas.trend,
                  direction: data.mensagensRecebidas.trend > 0 ? 'up' : data.mensagensRecebidas.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<MessageSquare className="w-6 h-6" />}
                onClick={() => handleCardClick('mensagens', 'Mensagens Recebidas')}
                className="col-span-1"
              >
                <ChannelBreakdown channels={data?.mensagensRecebidas?.channels || []} />
              </KpiCard>

              {/* Conversas Atuais */}
              <KpiCard
                title="CONVERSAS ATUAIS"
                value={data?.conversasAtuais?.total || 0}
                subtitle="ontem"
                trend={data?.conversasAtuais?.trend ? {
                  value: data.conversasAtuais.trend,
                  direction: data.conversasAtuais.trend > 0 ? 'up' : data.conversasAtuais.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<Users className="w-6 h-6" />}
                onClick={() => handleCardClick('conversas', 'Conversas Atuais')}
              />

              {/* Chats sem Resposta */}
              <KpiCard
                title="CHATS SEM RESPOSTAS"
                value={data?.chatsSemResposta?.total || 0}
                subtitle="ontem"
                trend={data?.chatsSemResposta?.trend ? {
                  value: data.chatsSemResposta.trend,
                  direction: data.chatsSemResposta.trend > 0 ? 'up' : data.chatsSemResposta.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<AlertCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('sem-resposta', 'Chats sem Resposta')}
                variant="warning"
              />

              {/* Fontes de Lead - Donut */}
              <Card 
                className="col-span-1 lg:col-span-2 xl:col-span-1 bg-white/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                onClick={() => handleCardClick('fontes', 'Fontes de Lead')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-700 dark:text-slate-300 text-sm font-medium">
                    FONTES DE LEAD
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DonutSources data={data?.fontesLead || []} />
                </CardContent>
              </Card>

              {/* Tempo de Resposta */}
              <KpiCard
                title="TEMPO DE RESPOSTA"
                value={data?.tempoResposta?.average || 0}
                subtitle="ontem"
                trend={data?.tempoResposta?.trend ? {
                  value: data.tempoResposta.trend,
                  direction: data.tempoResposta.trend > 0 ? 'up' : data.tempoResposta.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<Clock className="w-6 h-6" />}
                onClick={() => handleCardClick('tempo-resposta', 'Tempo de Resposta')}
                format="duration"
              />

              {/* Mais Tempo Esperando */}
              <KpiCard
                title="MAIS TEMPO ESPERANDO"
                value={data?.maiorEspera?.seconds || 0}
                subtitle="tempo máximo"
                icon={<Clock className="w-6 h-6" />}
                onClick={() => handleCardClick('maior-espera', 'Mais Tempo Esperando')}
                format="duration"
                variant="warning"
              />

              {/* Leads Ganhos */}
              <ValueCard
                title="LEADS GANHOS"
                value={data?.leadsGanhos?.amount || 0}
                count={data?.leadsGanhos?.count || 0}
                trend={data?.leadsGanhos?.trend ? {
                  value: data.leadsGanhos.trend,
                  direction: data.leadsGanhos.trend > 0 ? 'up' : data.leadsGanhos.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<CheckCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-ganhos', 'Leads Ganhos')}
                variant="success"
              />

              {/* Leads Ativos */}
              <ValueCard
                title="LEADS ATIVOS"
                value={data?.leadsAtivos?.amount || 0}
                count={data?.leadsAtivos?.count || 0}
                trend={data?.leadsAtivos?.trend ? {
                  value: data.leadsAtivos.trend,
                  direction: data.leadsAtivos.trend > 0 ? 'up' : data.leadsAtivos.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<Target className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-ativos', 'Leads Ativos')}
              />

              {/* Tarefas */}
              <Card 
                className="col-span-1 lg:col-span-2 bg-white/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                onClick={() => handleCardClick('tarefas', 'Tarefas')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-slate-700 dark:text-slate-300 text-sm font-medium">
                    TAREFAS
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600 dark:text-purple-300 mb-2">
                    {(data?.tarefas?.total || 0).toLocaleString('pt-BR')}
                  </div>
                  <TasksBar 
                    acompanhar={data?.tarefas?.acompanhar || 0}
                    retomar={data?.tarefas?.retomar || 0}
                    total={data?.tarefas?.total || 0}
                  />
                </CardContent>
              </Card>

              {/* Valor de Propostas */}
              <ValueCard
                title="VALOR DE PROPOSTAS ENVIADAS"
                value={data?.propostasEnviadas?.amount || 0}
                count={data?.propostasEnviadas?.count || 0}
                trend={data?.propostasEnviadas?.trend ? {
                  value: data.propostasEnviadas.trend,
                  direction: data.propostasEnviadas.trend > 0 ? 'up' : data.propostasEnviadas.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<FileText className="w-6 h-6" />}
                onClick={() => handleCardClick('propostas', 'Propostas Enviadas')}
              />

              {/* Leads Perdidos */}
              <ValueCard
                title="LEADS PERDIDOS"
                value={data?.leadsPerdidos?.amount || 0}
                count={data?.leadsPerdidos?.count || 0}
                trend={data?.leadsPerdidos?.trend ? {
                  value: data.leadsPerdidos.trend,
                  direction: data.leadsPerdidos.trend > 0 ? 'up' : data.leadsPerdidos.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<XCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-perdidos', 'Leads Perdidos')}
                variant="danger"
              />

              {/* Leads sem Tarefas */}
              <ValueCard
                title="LEADS SEM TAREFAS"
                value={data?.leadsSemTarefas?.amount || 0}
                count={data?.leadsSemTarefas?.count || 0}
                trend={data?.leadsSemTarefas?.trend ? {
                  value: data.leadsSemTarefas.trend,
                  direction: data.leadsSemTarefas.trend > 0 ? 'up' : data.leadsSemTarefas.trend < 0 ? 'down' : 'neutral'
                } : undefined}
                icon={<AlertCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('sem-tarefas', 'Leads sem Tarefas')}
                variant="warning"
              />
            </div>

            {/* Seção Analítica */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Séries Temporais */}
              <Card className="bg-white/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
                <CardHeader>
                  <CardTitle className="text-slate-700 dark:text-slate-300">
                    Evolução Temporal
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TimeSeries data={data?.timeSeries || []} />
                </CardContent>
              </Card>

              {/* Pipeline por Funil */}
              <Card className="bg-white/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
                <CardHeader>
                  <CardTitle className="text-slate-700 dark:text-slate-300">
                    Pipeline por Funil
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Implementar gráfico de barras empilhadas */}
                  <div className="text-slate-500 dark:text-slate-400 text-center py-8">
                    Gráfico de Pipeline em desenvolvimento
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Drawer para Drill-down */}
      <DrawerList
        isOpen={selectedDrawer.isOpen}
        onClose={() => setSelectedDrawer(prev => ({ ...prev, isOpen: false }))}
        title={selectedDrawer.title}
        type={selectedDrawer.type}
        filters={filters}
      />
    </div>
  );
}

// Skeleton Loading Content
function IndicadoresSkeletonContent() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <Card key={i} className="bg-white/50 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
            <CardHeader>
              <Skeleton className="h-4 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20 mb-2" />
              <Skeleton className="h-3 w-16" />
            </CardContent>
          </Card>
        ))}
    </div>
  );
}
