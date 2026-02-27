import React, { useState } from 'react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { 
  AlertCircle, 
  Clock, 
  DollarSign, 
  MessageSquare,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

// Tipos mínimos para os dados usados neste componente
interface Conversation { id: string; status: string; created_at: string; }
interface Message { id: string; created_at: string; is_from_me: boolean; conversation_id: string; }
interface Lead { id: string; source?: string | null; stage: string; value?: number | null; created_at: string; }
import { useMultipleFilters } from '@/core/hooks/useOptimizedFilter';

interface CommercialKPI {
  messages_received: number;
  messages_previous: number;
  active_conversations: number;
  conversations_previous: number;
  unanswered_chats: number;
  unanswered_previous: number;
  avg_response_time_minutes: number;
  response_time_previous: number;
  won_leads_today: number;
  revenue_today: number;
  revenue_previous: number;
  active_leads: number;
  active_leads_previous: number;
  leads_lost_value: number;
  proposals_value: number;
  tasks_count: number;
  lead_sources: Array<{
    source: string;
    count: number;
    percentage: number;
  }>;
}

type DateFilter = 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom';

const CommercialIndicators: React.FC = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');

  // Buscar KPIs baseados no filtro de data
  const { data: kpiData, isLoading } = useQuery({
    queryKey: ['commercial-kpis', companyId, dateFilter],
    queryFn: async () => {
      if (!companyId) return null;

      const endDate = new Date();
      let startDate = new Date();

      switch (dateFilter) {
        case 'today':
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'yesterday':
          startDate.setDate(startDate.getDate() - 1);
          startDate.setHours(0, 0, 0, 0);
          endDate.setDate(endDate.getDate() - 1);
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case 'all':
          startDate = new Date('2020-01-01');
          break;
      }

      // Buscar conversas ativas
      const { data: conversations } = await supabase
        .from(TABLES.CHAT_CONVERSATIONS)
        .select('id, status, created_at')
        .eq('hub_company_id', companyId)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Buscar mensagens
      let messages: Message[] = [];
      if (conversations && conversations.length > 0) {
        const { data } = await supabase
          .from(TABLES.CHAT_MESSAGES)
          .select('id, created_at, is_from_me, conversation_id')
          .in('conversation_id', conversations.map(c => c.id));
          
        messages = (data || []) as Message[];
      }

      // Buscar leads
      // Buscar leads (Deals/Negócios)
      const { data: leads } = await supabase
        .from(TABLES.CRM_DEALS)
        .select('id, source:legacy_source, stage, value, created_at')
        .eq('hub_company_id', companyId)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Filtros memoizados para melhor performance
      const conversationsData = (conversations || []) as Conversation[];
      const messagesData = (messages || []) as Message[];
      const leadsData = (leads || []) as Lead[];

      const filteredMessages = useMultipleFilters(messagesData, {
        inbound: (m) => m.is_from_me === false
      });
      
      const filteredConversations = useMultipleFilters(conversationsData, {
        open: (c) => ['open', 'pending', 'assigned'].includes(c.status)
      });
      
      const filteredLeads = useMultipleFilters(leadsData, {
        won: (l) => l.stage === 'won',
        active: (l) => !['won', 'lost'].includes(l.stage)
      });

      const messagesReceived = filteredMessages.inbound?.length || 0;
      const activeConversations = filteredConversations.open?.length || 0;
      const unansweredChats = filteredConversations.open?.length || 0;
      const wonLeads = filteredLeads.won?.length || 0;
      const revenueToday = filteredLeads.won?.reduce((acc, l) => acc + (l.value || 0), 0) || 0;
      const activeLeads = filteredLeads.active?.length || 0;

      // Calcular fontes de lead
      const sourceCounts = leadsData?.reduce((acc, lead) => {
        const source = lead.source || 'Outros';
        acc[source] = (acc[source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const totalLeads = leadsData?.length || 0;
      const leadSources = Object.entries(sourceCounts).map(([source, count]) => ({
        source,
        count,
        percentage: totalLeads > 0 ? (count / totalLeads) * 100 : 0
      }));

      return {
        messages_received: messagesReceived,
        messages_previous: 0, // Calcular período anterior posteriormente
        active_conversations: activeConversations,
        conversations_previous: 0,
        unanswered_chats: unansweredChats,
        unanswered_previous: 0,
        avg_response_time_minutes: 0,
        response_time_previous: 0,
        won_leads_today: wonLeads,
        revenue_today: revenueToday,
        revenue_previous: 0,
        active_leads: activeLeads,
        active_leads_previous: 0,
        leads_lost_value: 0,
        proposals_value: 0,
        tasks_count: 0,
        lead_sources: leadSources
      } as CommercialKPI;
    },
    enabled: !!companyId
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

  const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) return 0;
    return ((current - previous) / previous) * 100;
  };

  const getFilterLabel = (filter: DateFilter) => {
    switch (filter) {
      case 'today': return 'Hoje';
      case 'yesterday': return 'Ontem';
      case 'week': return 'Semana';
      case 'month': return 'Mês';
      case 'all': return 'Todos';
      case 'custom': return 'Período';
      default: return 'Hoje';
    }
  };

  return (
    <div className="h-full bg-background p-6">
      {/* Filtros de período */}
      <div className="flex items-center gap-2 mb-6">
        {(['today', 'yesterday', 'week', 'month', 'all'] as DateFilter[]).map((filter) => (
          <Badge
            key={filter}
            variant={dateFilter === filter ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => setDateFilter(filter)}
          >
            {getFilterLabel(filter)}
          </Badge>
        ))}
        <Badge variant="outline" className="cursor-pointer">
          Período
        </Badge>
        <Badge variant="outline" className="cursor-pointer">
          Detalhes
        </Badge>
        <Badge 
          variant="outline" 
          className="text-muted-foreground cursor-pointer"
          onClick={() => setDateFilter('today')}
        >
          Limpar
        </Badge>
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
                <p className="text-3xl font-bold">{kpiData?.messages_received || 0}</p>
                <p className="text-sm text-muted-foreground">{getFilterLabel(dateFilter).toLowerCase()}</p>
                <p className="text-sm text-muted-foreground">
                  {calculatePercentageChange(kpiData?.messages_received || 0, kpiData?.messages_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {kpiData?.messages_previous || 0}
            </p>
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
                <p className="text-sm text-muted-foreground">{getFilterLabel(dateFilter).toLowerCase()}</p>
                <p className="text-sm text-red-500">
                  {calculatePercentageChange(kpiData?.active_conversations || 0, kpiData?.conversations_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {kpiData?.conversations_previous || 0}
            </p>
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
                <p className="text-sm text-muted-foreground">{getFilterLabel(dateFilter).toLowerCase()}</p>
                <p className="text-sm text-muted-foreground">
                  {calculatePercentageChange(kpiData?.unanswered_chats || 0, kpiData?.unanswered_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {kpiData?.unanswered_previous || 0}
            </p>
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
                  <div className="w-16 h-16 bg-background dark:bg-background rounded-full flex items-center justify-center">
                    <span className="text-lg font-bold text-green-600">
                      {kpiData?.lead_sources?.reduce((acc, source) => acc + source.count, 0) || 0}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              {kpiData?.lead_sources?.slice(0, 5).map((source, index) => {
                const colors = ['bg-green-500', 'bg-blue-500', 'bg-orange-500', 'bg-purple-500', 'bg-gray-500'];
                return (
                  <div key={source.source} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${colors[index] || 'bg-gray-500'}`}></div>
                      <span>{source.source}</span>
                    </div>
                    <span>{source.count} ({source.percentage.toFixed(1)}%)</span>
                  </div>
                );
              }) || (
                <div className="text-xs text-muted-foreground text-center">
                  Nenhum dado disponível
                </div>
              )}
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
                <p className="text-sm text-muted-foreground">{getFilterLabel(dateFilter).toLowerCase()}</p>
                <p className="text-sm text-muted-foreground">
                  {calculatePercentageChange(kpiData?.avg_response_time_minutes || 0, kpiData?.response_time_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {formatTime(kpiData?.response_time_previous || 0)}
            </p>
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
                <p className="text-3xl font-bold text-yellow-600">
                  {formatTime(0)} {/* Calcular depois */}
                </p>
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
                <p className="text-sm text-muted-foreground">
                  {calculatePercentageChange(kpiData?.revenue_today || 0, kpiData?.revenue_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {formatCurrency(kpiData?.revenue_previous || 0)}
            </p>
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
                  {kpiData?.active_leads || 0}
                </p>
                <p className="text-sm text-muted-foreground">{kpiData?.active_leads || 0} items</p>
                <p className="text-sm text-muted-foreground">
                  {calculatePercentageChange(kpiData?.active_leads || 0, kpiData?.active_leads_previous || 0).toFixed(1)}%
                </p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Anterior: {kpiData?.active_leads_previous || 0}
            </p>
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
            <p className="text-5xl font-bold text-blue-600">{kpiData?.tasks_count || 0}</p>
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
                <p className="text-3xl font-bold text-blue-600">
                  {formatCurrency(kpiData?.proposals_value || 0)}
                </p>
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
                <p className="text-3xl font-bold text-red-600">
                  {formatCurrency(kpiData?.leads_lost_value || 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CommercialIndicators;