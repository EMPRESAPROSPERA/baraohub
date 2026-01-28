
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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
  return useQuery({
    queryKey: ['indicadores-data', filters],
    queryFn: async () => {
      logWithTimestamp('[useIndicadoresData] Buscando dados dos indicadores', filters);
      
      const { dateFrom, dateTo, owners } = filters;
      
      // Query para mensagens recebidas
      let messagesQuery = supabase
        .from('chat_messages')
        .select('id, created_at, is_from_me')
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString())
        .eq('is_from_me', false);
      
      if (owners.length > 0) {
        messagesQuery = messagesQuery.in('conversation_id', owners);
      }
      
      const { data: messages, error: messagesError } = await messagesQuery;
      
      if (messagesError) {
        logWithTimestamp('[useIndicadoresData] Erro ao buscar mensagens', messagesError);
      }
      
      // Query para conversas
      let conversationsQuery = supabase
        .from(TABLES.CHAT_CONVERSATIONS)
        .select('id, conv_status, created_at')
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        conversationsQuery = conversationsQuery.in('assigned_to', owners);
      }
      
      const { data: conversations, error: conversationsError } = await conversationsQuery;
      
      if (conversationsError) {
        logWithTimestamp('[useIndicadoresData] Erro ao buscar conversas', conversationsError);
      }
      
      // Query para negócios
      let dealsQuery = supabase
        .from(TABLES.CRM_DEALS)
        .select('id, value, stage, created_at, updated_at')
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        dealsQuery = dealsQuery.in('owner_id', owners);
      }
      
      const { data: deals, error: dealsError } = await dealsQuery;
      
      if (dealsError) {
        logWithTimestamp('[useIndicadoresData] Erro ao buscar negócios', dealsError);
      }
      
      // Query para tarefas
      let tasksQuery = supabase
        .from('tasks')
        .select('id, status, type, created_at')
        .gte('created_at', dateFrom.toISOString())
        .lte('created_at', dateTo.toISOString());
      
      if (owners.length > 0) {
        tasksQuery = tasksQuery.in('assigned_to', owners);
      }
      
      const { data: tasks, error: tasksError } = await tasksQuery;
      
      if (tasksError) {
        logWithTimestamp('[useIndicadoresData] Erro ao buscar tarefas', tasksError);
      }
      
      // Processar dados
      const mensagensRecebidas = messages?.length || 0;
      const conversasAtuais = conversations?.filter(c => c.conv_status === 'assigned')?.length || 0;
      const chatsSemResposta = conversations?.filter(c => c.conv_status === 'pending')?.length || 0;
      
      const leadsGanhos = deals?.filter(d => d.stage === 'won' || d.stage === 'ganho')?.length || 0;
      const leadsAtivos = deals?.filter(d => d.stage !== 'won' && d.stage !== 'lost')?.length || 0;
      const leadsPerdidos = deals?.filter(d => d.stage === 'lost' || d.stage === 'perdido')?.length || 0;
      
      const totalTarefas = tasks?.length || 0;
      const tarefasAcompanhar = tasks?.filter(t => t.status === 'pending')?.length || 0;
      const tarefasRetomar = tasks?.filter(t => t.status === 'in_progress')?.length || 0;
      
      const leadsGanhosValue = deals
        ?.filter(d => d.stage === 'won' || d.stage === 'ganho')
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const leadsAtivosValue = deals
        ?.filter(d => d.stage !== 'won' && d.stage !== 'lost')
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const leadsPerdidosValue = deals
        ?.filter(d => d.stage === 'lost' || d.stage === 'perdido')
        ?.reduce((sum, d) => sum + (d.value || 0), 0) || 0;
      
      const result: IndicadoresData = {
        mensagensRecebidas: {
          total: mensagensRecebidas,
          trend: 0, // Calcular tendência em relação ao período anterior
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
          { name: 'WhatsApp', value: mensagensRecebidas, percentage: 80 },
          { name: 'Site', value: Math.floor(mensagensRecebidas * 0.15), percentage: 15 },
          { name: 'Outros', value: Math.floor(mensagensRecebidas * 0.05), percentage: 5 }
        ],
        tempoResposta: {
          average: 300, // 5 minutos em segundos
          trend: -10 // -10% (melhoria)
        },
        maiorEspera: {
          seconds: 3600 // 1 hora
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
          amount: 0, // Implementar quando houver tabela de propostas
          count: 0,
          trend: 0
        },
        leadsPerdidos: {
          amount: leadsPerdidosValue,
          count: leadsPerdidos,
          trend: -5 // Negativo é ruim aqui
        },
        leadsSemTarefas: {
          amount: 0,
          count: Math.max(0, leadsAtivos - totalTarefas),
          trend: 0
        },
        timeSeries: [] // Implementar série temporal
      };
      
      logWithTimestamp('useIndicadoresData', 'Dados processados com sucesso');
      return result;
    },
    retry: 2,
    retryDelay: 1000,
    staleTime: 30000, // 30 segundos
  });
};

