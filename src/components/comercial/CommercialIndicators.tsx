import React from 'react';
import { useCompany } from '@/contexts/CompanyContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  MessageSquare, 
  Users, 
  Clock, 
  TrendingUp,
  Target,
  DollarSign,
  AlertCircle,
  BarChart3,
  Pause,
  Play
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface KPIData {
  active_conversations: number;
  messages_today: number;
  unanswered_chats: number;
  avg_response_time_minutes: number;
  won_leads_today: number;
  revenue_today: number;
}

const CommercialIndicators: React.FC = () => {
  const { company } = useCompany();

  // Buscar KPIs
  const { data: kpiData } = useQuery({
    queryKey: ['commercial-kpis'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_commercial_kpis')
        .select('*')
        .single();
      
      if (error) throw error;
      return data as KPIData;
    }
  });

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="h-full bg-background p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">MP Especialista em Consórcio — Indicadores</h1>
            <p className="text-muted-foreground">Última atualização: 10:06:18</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Pause className="h-4 w-4 mr-2" />
              Pausar
            </Button>
            <Button variant="outline" size="sm">
              <BarChart3 className="h-4 w-4 mr-2" />
              CRM
            </Button>
            <Button variant="outline" size="sm">
              <Users className="h-4 w-4 mr-2" />
              Atendimentos
            </Button>
            <Button variant="outline" size="sm">
              <Target className="h-4 w-4 mr-2" />
              Campanhas
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex items-center gap-2 mt-4">
          <Badge variant="default">Hoje</Badge>
          <Badge variant="outline">Ontem</Badge>
          <Badge variant="outline">Semana</Badge>
          <Badge variant="outline">Mês</Badge>
          <Badge variant="outline">Todos</Badge>
          <Badge variant="outline">Período</Badge>
          <Badge variant="outline">Detalhes</Badge>
          <Badge variant="outline" className="text-muted-foreground">
            Limpar
          </Badge>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Mensagens Recebidas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              MENSAGENS RECEBIDAS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <MessageSquare className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-3xl font-bold">{kpiData?.messages_today || 0}</p>
                <p className="text-sm text-muted-foreground">ontem</p>
                <p className="text-sm text-muted-foreground">~ 0%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Nenhum canal ativo</p>
            <p className="text-xs text-muted-foreground">Anterior: 0</p>
          </CardContent>
        </Card>

        {/* Conversas Atuais */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              CONVERSAS ATUAIS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-3xl font-bold text-blue-600">{kpiData?.active_conversations || 0}</p>
                <p className="text-sm text-muted-foreground">ontem</p>
                <p className="text-sm text-red-500">↗ 100%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Anterior: 1</p>
          </CardContent>
        </Card>

        {/* Chats Sem Resposta */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              CHATS SEM RESPOSTA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-3xl font-bold text-yellow-600">{kpiData?.unanswered_chats || 0}</p>
                <p className="text-sm text-muted-foreground">ontem</p>
                <p className="text-sm text-muted-foreground">~ 0%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Anterior: 0</p>
          </CardContent>
        </Card>

        {/* Fontes de Lead - Donut Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              FONTES DE LEAD
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center">
              <div className="relative w-24 h-24">
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-green-400 via-blue-500 to-purple-600 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                    <span className="text-lg font-bold text-green-600">100</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span>WhatsApp</span>
                </div>
                <span>45 (45.0%)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span>Site</span>
                </div>
                <span>25 (25.0%)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                  <span>Indicação</span>
                </div>
                <span>15 (15.0%)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                  <span>Outros</span>
                </div>
                <span>10 (10.0%)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gray-500"></div>
                  <span>Outros</span>
                </div>
                <span>5 (5.0%)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Segunda linha de KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Tempo de Resposta */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              TEMPO DE RESPOSTA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-3xl font-bold text-blue-600">
                  {formatTime(kpiData?.avg_response_time_minutes || 0)}
                </p>
                <p className="text-sm text-muted-foreground">ontem</p>
                <p className="text-sm text-red-500">↗ 8.5%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Anterior: 5:12</p>
          </CardContent>
        </Card>

        {/* Mais Tempo Esperando */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              MAIS TEMPO ESPERANDO
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Clock className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-3xl font-bold text-yellow-600">22:00</p>
                <p className="text-sm text-muted-foreground">tempo máximo</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Leads Ganhos */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              LEADS GANHOS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-3xl font-bold text-green-600">
                  {formatCurrency(kpiData?.revenue_today || 0)}
                </p>
                <p className="text-sm text-muted-foreground">{kpiData?.won_leads_today || 0} items</p>
                <p className="text-sm text-muted-foreground">— 0%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Ant: 0</p>
          </CardContent>
        </Card>

        {/* Leads Ativos */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              LEADS ATIVOS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-3xl font-bold text-blue-600">
                  {formatCurrency(0)}
                </p>
                <p className="text-sm text-muted-foreground">0 items</p>
                <p className="text-sm text-muted-foreground">— 0%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">Ant: 0</p>
          </CardContent>
        </Card>
      </div>

      {/* Terceira linha de KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
        {/* Tarefas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              TAREFAS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-5xl font-bold text-blue-600">156</p>
          </CardContent>
        </Card>

        {/* Valor de Propostas Enviadas */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              VALOR DE PROPOSTAS ENVIADAS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <DollarSign className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-3xl font-bold text-blue-600">R$ 3.4 M</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Leads Perdidos */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              LEADS PERDIDOS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <AlertCircle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-3xl font-bold text-red-600">R$ 0</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CommercialIndicators;