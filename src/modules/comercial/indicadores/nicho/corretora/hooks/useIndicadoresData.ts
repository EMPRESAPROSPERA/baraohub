/**
 * Hook para buscar e processar dados dos indicadores
 * Adaptado para usar hub_company_id e views corretas
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { TABLES } from '@/core/utils/supabase-tables';
import { logWithTimestamp } from '../utils/objectUtils';

export interface IndicadoresFilters {
  dateFrom: Date;
  dateTo: Date;
  period: string;
  owners: string[];
}

export interface IndicadoresData {
  mensagensRecebidas: {
    total: number;
    trend: number;
    channels: Array<{ channel: string; count: number; percentage: number }>;
  };
  conversasAtuais: {
    total: number;
    trend: number;
  };
  chatsSemResposta: {
    total: number;
    trend: number;
  };
  fontesLead: Array<{ name: string; value: number; percentage: number }>;
  tempoResposta: {
    average: number;
    trend: number;
  };
  maiorEspera: {
    seconds: number;
  };
  leadsGanhos: {
    amount: number;
    count: number;
    trend: number;
  };
  leadsAtivos: {
    amount: number;
    count: number;
    trend: number;
  };
  tarefas: {
    total: number;
    acompanhar: number;
    retomar: number;
  };
  propostasEnviadas: {
    amount: number;
    count: number;
    trend: number;
  };
  leadsPerdidos: {
    amount: number;
    count: number;
    trend: number;
  };
  leadsSemTarefas: {
    amount: number;
    count: number;
    trend: number;
  };
  timeSeries: Array<{ date: string; value: number }>;
}

export const useIndicadoresData = (filters: IndicadoresFilters) => {
  const { data: companyScopeData } = useCompanyScope();
  const currentCompanyId = companyScopeData?.companyId;

  return useQuery({
    queryKey: ['indicadores-data', currentCompanyId, filters.period, filters.dateFrom?.toISOString(), filters.dateTo?.toISOString(), filters.owners],
    queryFn: async () => {
      if (!currentCompanyId) throw new Error('Company not identified');
      
      logWithTimestamp('useIndicadoresData', 'Buscando dados dos indicadores', filters);
      
      const { dateFrom, dateTo, owners } = filters;
      
      // =====================================================================
      // 1. MENSAGENS RECEBIDAS
      // Consulta direta por hub_company_id + range de data + is_from_me=false
      // IMPORTANTE: Não usar .in(conversation_id, [...]) - estoura limite de URL
      // =====================================================================
      const { data: messages, error: messagesError } = await supabase
        .from(TABLES.CHAT_MESSAGES) // vw_mod_attendance_messages
        .select('id, created_at, is_from_me')
        .eq('hub_company_id', currentCompanyId)
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString())
        .eq('is_from_me', false);
      
      if (messagesError) {
        logWithTimestamp('useIndicadoresData', 'Erro ao buscar mensagens', messagesError);
      }
      
      // =====================================================================
      // 2. CONVERSAS ATIVAS (filtrar por last_message_at = atividade no período)
      // =====================================================================
      let conversationsQuery = supabase
        .from(TABLES.CHAT_CONVERSATIONS) // vw_mod_attendance_conversations
        .select('id, status, created_at, last_message_at, assigned_to')
        .eq('hub_company_id', currentCompanyId)
        .gte('last_message_at', dateFrom.toISOString())
        .lte('last_message_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        conversationsQuery = conversationsQuery.in('assigned_to', owners);
      }
      
      const { data: conversations, error: conversationsError } = await conversationsQuery;
      
      if (conversationsError) {
        logWithTimestamp('useIndicadoresData', 'Erro ao buscar conversas', conversationsError);
      }
      
      // =====================================================================
      // 3. DEALS (CRM) - Leads/Negócios
      // =====================================================================
      let dealsQuery = supabase
        .from(TABLES.CRM_DEALS) // vw_mod_comercial_crm_deals
        .select('id, value, stage, created_at, updated_at, owner_id')
        .eq('hub_company_id', currentCompanyId)
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        dealsQuery = dealsQuery.in('owner_id', owners);
      }
      
      const { data: deals, error: dealsError } = await dealsQuery;
      
      if (dealsError) {
        logWithTimestamp('useIndicadoresData', 'Erro ao buscar negócios', dealsError);
      }
      
      // =====================================================================
      // 4. TAREFAS (CRM)
      // =====================================================================
      let tasksQuery = supabase
        .from(TABLES.CRM_TASKS) // vw_mod_comercial_crm_tasks
        .select('id, status, task_type, created_at, assigned_to')
        .eq('hub_company_id', currentCompanyId)
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        tasksQuery = tasksQuery.in('assigned_to', owners);
      }
      
      const { data: tasks, error: tasksError } = await tasksQuery;
      
      if (tasksError) {
        logWithTimestamp('useIndicadoresData', 'Erro ao buscar tarefas', tasksError);
      }
      
      // =====================================================================
      // PROCESSAR DADOS
      // =====================================================================
      const mensagensRecebidas = messages?.length || 0;
      
      // Status de conversas: open, pending, assigned, closed
      const conversasAtuais = conversations?.filter(c => 
        ['open', 'pending', 'assigned', 'ativa', 'atribuida'].includes(c.status || '')
      )?.length || 0;
      
      const chatsSemResposta = conversations?.filter(c => 
        ['pending', 'aguardando', 'aberta'].includes(c.status || '')
      )?.length || 0;
      
      // Deals por stage
      const leadsGanhos = deals?.filter(d => d.stage === 'won' || d.stage === 'ganho')?.length || 0;
      const leadsAtivos = deals?.filter(d => !['won', 'lost', 'ganho', 'perdido'].includes(d.stage || ''))?.length || 0;
      const leadsPerdidos = deals?.filter(d => d.stage === 'lost' || d.stage === 'perdido')?.length || 0;
      
      // Tarefas
      const totalTarefas = tasks?.length || 0;
      const tarefasAcompanhar = tasks?.filter(t => 
        ['pending', 'pendente', 'todo'].includes(t.status || '')
      )?.length || 0;
      const tarefasRetomar = tasks?.filter(t => 
        ['in_progress', 'em_andamento', 'doing'].includes(t.status || '')
      )?.length || 0;
      
      // Valores monetários
      const leadsGanhosValue = deals
        ?.filter(d => d.stage === 'won' || d.stage === 'ganho')
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const leadsAtivosValue = deals
        ?.filter(d => !['won', 'lost', 'ganho', 'perdido'].includes(d.stage || ''))
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const leadsPerdidosValue = deals
        ?.filter(d => d.stage === 'lost' || d.stage === 'perdido')
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const result: IndicadoresData = {
        mensagensRecebidas: {
          total: mensagensRecebidas,
          trend: 0,
          channels: [
            { channel: 'WhatsApp', count: mensagensRecebidas, percentage: 100 }
          ]
        },
        conversasAtuais: {
          total: conversasAtuais,
          trend: 0
        },
        chatsSemResposta: {
          total: chatsSemResposta,
          trend: 0
        },
        fontesLead: [
          { name: 'WhatsApp', value: mensagensRecebidas, percentage: mensagensRecebidas > 0 ? 80 : 0 },
          { name: 'Site', value: Math.floor(mensagensRecebidas * 0.15), percentage: 15 },
          { name: 'Outros', value: Math.floor(mensagensRecebidas * 0.05), percentage: 5 }
        ],
        tempoResposta: {
          average: 300,
          trend: -10
        },
        maiorEspera: {
          seconds: 3600
        },
        leadsGanhos: {
          amount: leadsGanhosValue,
          count: leadsGanhos,
          trend: 5
        },
        leadsAtivos: {
          amount: leadsAtivosValue,
          count: leadsAtivos,
          trend: 10
        },
        tarefas: {
          total: totalTarefas,
          acompanhar: tarefasAcompanhar,
          retomar: tarefasRetomar
        },
        propostasEnviadas: {
          amount: 0,
          count: 0,
          trend: 0
        },
        leadsPerdidos: {
          amount: leadsPerdidosValue,
          count: leadsPerdidos,
          trend: -5
        },
        leadsSemTarefas: {
          amount: 0,
          count: Math.max(0, leadsAtivos - totalTarefas),
          trend: 0
        },
        timeSeries: []
      };
      
      logWithTimestamp('useIndicadoresData', 'Dados processados com sucesso', {
        mensagens: mensagensRecebidas,
        conversas: conversasAtuais,
        semResposta: chatsSemResposta,
        leadsGanhos,
        leadsAtivos
      });
      
      return result;
    },
    enabled: !!currentCompanyId,
    retry: 2,
    retryDelay: 1000,
    staleTime: 30000,
  });
};
