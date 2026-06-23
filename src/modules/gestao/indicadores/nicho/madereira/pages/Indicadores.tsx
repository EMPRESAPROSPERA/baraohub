import React, { useEffect, useState } from 'react';
import { useIndicadoresData } from '../hooks/useIndicadoresData';
import { IndicadoresFilters as IndicadoresFiltersComponent } from '../components/indicadores/IndicadoresFilters';
import { KpiCard } from '../components/indicadores/KpiCard';
import { ChannelBreakdown } from '../components/indicadores/ChannelBreakdown';
import { DonutSources } from '../components/indicadores/DonutSources';
import { TimeSeries } from '../components/indicadores/TimeSeries';
import { TasksBar } from '../components/indicadores/TasksBar';
import { ValueCard } from '../components/indicadores/ValueCard';
import { DrawerList } from '../components/indicadores/DrawerList';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Skeleton } from "@/core/ui/library/skeleton";
import { useTheme } from '@/core/ui/context/ThemeProvider';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  DollarSign, 
  FileText, 
  Kanban,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Monitor,
  Moon,
  PauseCircle,
  PlayCircle,
  Settings,
  Sun,
  Target,
  TrendingUp,
  Users,
  XCircle
} from 'lucide-react';

export interface IndicadoresFiltersType {
  dateFrom: Date;
  dateTo: Date;
  period: 'hoje' | 'ontem' | 'semana' | 'mes' | 'periodo' | 'todos';
  owners: string[];
}

export default function Indicadores() {
  const { theme, setTheme } = useTheme();
  const { data: companyScope } = useCompanyScope();
  const empresaLabel =
    companyScope?.companyCode === 'MOVEIS' ? 'Barão dos Móveis'
    : companyScope?.companyCode === 'MADEIRAS' ? 'Barão das Madeiras'
    : 'Barão Hub';
  
  const [filters, setFilters] = useState<IndicadoresFiltersType>({
    dateFrom: new Date(new Date().setHours(0, 0, 0, 0)),
    dateTo: new Date(new Date().setHours(23, 59, 59, 999)),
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
    isLoading, 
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

  // Toggle de tema
  const toggleTheme = () => {
    if (theme === 'dark') {
      setTheme('light');
    } else if (theme === 'light') {
      setTheme('system');
    } else {
      setTheme('dark');
    }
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
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              MP Especialista em Consórcio – Indicadores
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              {headerDescription}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
          </div>
        </div>
      </div>
      
      {/* Filters */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
        <IndicadoresFiltersComponent
          filters={filters}
          onFiltersChange={setFilters}
        />
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isLoading && !data ? (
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
                trend={data?.mensagensRecebidas?.trend}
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
                trend={data?.conversasAtuais?.trend}
                icon={<Users className="w-6 h-6" />}
                onClick={() => handleCardClick('conversas', 'Conversas Atuais')}
              />

              {/* Chats sem Resposta */}
              <KpiCard
                title="CHATS SEM RESPOSTAS"
                value={data?.chatsSemResposta?.total || 0}
                subtitle="ontem"
                trend={data?.chatsSemResposta?.trend}
                icon={<AlertCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('sem-resposta', 'Chats sem Resposta')}
                variant="warning"
              />

              {/* Fontes de Lead - Donut */}
              <Card 
                className="col-span-1 lg:col-span-2 xl:col-span-1 bg-card/50 dark:bg-card/30 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                onClick={() => handleCardClick('fontes', 'Fontes de Lead')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-foreground dark:text-foreground dark:text-slate-300 text-sm font-medium">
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
                trend={data?.tempoResposta?.trend}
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
                trend={data?.leadsGanhos?.trend}
                icon={<CheckCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-ganhos', 'Leads Ganhos')}
                variant="success"
              />

              {/* Leads Ativos */}
              <ValueCard
                title="LEADS ATIVOS"
                value={data?.leadsAtivos?.amount || 0}
                count={data?.leadsAtivos?.count || 0}
                trend={data?.leadsAtivos?.trend}
                icon={<Target className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-ativos', 'Leads Ativos')}
              />

              {/* Tarefas */}
              <Card 
                className="col-span-1 lg:col-span-2 bg-card/50 dark:bg-card/30 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-white/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                onClick={() => handleCardClick('tarefas', 'Tarefas')}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-foreground dark:text-foreground dark:text-slate-300 text-sm font-medium">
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
                trend={data?.propostasEnviadas?.trend}
                icon={<FileText className="w-6 h-6" />}
                onClick={() => handleCardClick('propostas', 'Propostas Enviadas')}
              />

              {/* Leads Perdidos */}
              <ValueCard
                title="LEADS PERDIDOS"
                value={data?.leadsPerdidos?.amount || 0}
                count={data?.leadsPerdidos?.count || 0}
                trend={data?.leadsPerdidos?.trend}
                icon={<XCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('leads-perdidos', 'Leads Perdidos')}
                variant="danger"
              />

              {/* Leads sem Tarefas */}
              <ValueCard
                title="LEADS SEM TAREFAS"
                value={data?.leadsSemTarefas?.amount || 0}
                count={data?.leadsSemTarefas?.count || 0}
                trend={data?.leadsSemTarefas?.trend}
                icon={<AlertCircle className="w-6 h-6" />}
                onClick={() => handleCardClick('sem-tarefas', 'Leads sem Tarefas')}
                variant="warning"
              />
            </div>

            {/* Seção Analítica */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Séries Temporais */}
              <Card className="bg-card/50 dark:bg-card/30 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
                <CardHeader>
                  <CardTitle className="text-foreground dark:text-foreground dark:text-slate-300">
                    Evolução Temporal
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TimeSeries data={data?.timeSeries || []} />
                </CardContent>
              </Card>

              {/* Pipeline por Funil */}
              <Card className="bg-card/50 dark:bg-card/30 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
                <CardHeader>
                  <CardTitle className="text-foreground dark:text-foreground dark:text-slate-300">
                    Pipeline por Funil
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Implementar gráfico de barras empilhadas */}
                  <div className="text-muted-foreground dark:text-muted-foreground/70 dark:text-slate-400 text-center py-8">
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
          <Card key={i} className="bg-card/50 dark:bg-card/30 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50">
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
