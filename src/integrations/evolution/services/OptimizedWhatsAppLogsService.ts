import { supabase } from '@/integrations/supabase/client';

export interface WhatsAppLogEvent {
  id: string;
  original_log_id: string;
  user_id: string;
  integration_id: string;
  event_type: string;
  message: string;
  status: string;
  has_event_data: boolean;
  event_summary: unknown;
  created_at: string;
}

export interface WhatsAppLogEventData {
  id: string;
  event_data: unknown;
}

/**
 * 🚀 Serviço Otimizado para WhatsApp Logs
 * 
 * PROBLEMA RESOLVIDO:
 * - Tabela whatsapp_logs tinha 5MB por linha (campo event_data)
 * - Causava lentidão e travamento no frontend
 * - Realtime carregava dados pesados desnecessariamente
 * 
 * SOLUÇÃO:
 * - Nova tabela whatsapp_log_events (leve, sem event_data)
 * - event_data carregado sob demanda via RPC
 * - Realtime usa dados leves
 * - Performance drasticamente melhorada
 */
export class OptimizedWhatsAppLogsService {
  
  /**
   * 🚀 Buscar eventos de log (dados leves)
   */
  static async getLogEvents(params: {
    userId?: string;
    integrationId?: string;
    eventType?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{
    data: WhatsAppLogEvent[];
    count: number;
  }> {
    console.log('📊 OptimizedWhatsAppLogsService: Buscando eventos leves...', params);
    
    try {
      let query = supabase
        .from('whatsapp_log_events')
        .select('*', { count: 'exact' });
      
      // Aplicar filtros
      if (params.userId) {
        query = query.eq('user_id', params.userId);
      }
      
      if (params.integrationId) {
        query = query.eq('integration_id', params.integrationId);
      }
      
      if (params.eventType) {
        query = query.eq('event_type', params.eventType);
      }
      
      // Paginação
      query = query
        .order('created_at', { ascending: false })
        .range(params.offset || 0, (params.offset || 0) + (params.limit || 50) - 1);
      
      const { data, error, count } = await query;
      
      if (error) {
        console.error('❌ Erro ao buscar eventos de log:', error);
        throw error;
      }
      
      console.log(`✅ ${data?.length || 0} eventos carregados (total: ${count})`);
      
      return {
        data: data || [],
        count: count || 0
      };
      
    } catch (error) {
      console.error('💥 Erro crítico em getLogEvents:', error);
      throw error;
    }
  }
  
  /**
   * 🎯 Buscar event_data sob demanda (dados pesados)
   */
  static async getEventData(logId: string): Promise<unknown> {
    console.log('📋 OptimizedWhatsAppLogsService: Carregando event_data para log:', logId);
    
    try {
      const { data, error } = await supabase.rpc('get_whatsapp_log_event_data', {
        p_log_id: logId
      });
      
      if (error) {
        console.error('❌ Erro ao buscar event_data:', error);
        throw error;
      }
      
      console.log('✅ Event_data carregado:', {
        logId,
        dataSize: JSON.stringify(data || {}).length,
        hasData: !!data
      });
      
      return data;
      
    } catch (error) {
      console.error('💥 Erro crítico ao carregar event_data:', error);
      throw error;
    }
  }
  
  /**
   * 📊 Estatísticas de logs (otimizadas)
   */
  static async getLogStats(params: {
    userId?: string;
    integrationId?: string;
    hours?: number;
  } = {}): Promise<{
    total: number;
    byType: Record<string, number>;
    withEventData: number;
    avgSizeEstimate: number;
  }> {
    console.log('📈 OptimizedWhatsAppLogsService: Calculando estatísticas...', params);
    
    try {
      let query = supabase
        .from('whatsapp_log_events')
        .select('event_type, has_event_data, event_summary');
      
      // Aplicar filtros
      if (params.userId) {
        query = query.eq('user_id', params.userId);
      }
      
      if (params.integrationId) {
        query = query.eq('integration_id', params.integrationId);
      }
      
      if (params.hours) {
        const cutoff = new Date(Date.now() - params.hours * 60 * 60 * 1000).toISOString();
        query = query.gte('created_at', cutoff);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error('❌ Erro ao buscar estatísticas:', error);
        throw error;
      }
      
      // Calcular estatísticas
      const total = data?.length || 0;
      const byType: Record<string, number> = {};
      let withEventData = 0;
      let totalSizeEstimate = 0;
      
      data?.forEach(event => {
        // Contar por tipo
        byType[event.event_type] = (byType[event.event_type] || 0) + 1;
        
        // Contar com event_data
        if (event.has_event_data) {
          withEventData++;
        }
        
        // Somar tamanho estimado
        if (event.event_summary && typeof event.event_summary === 'object' && 'size_estimate' in event.event_summary) {
          totalSizeEstimate += Number(event.event_summary.size_estimate) || 0;
        }
      });
      
      const stats = {
        total,
        byType,
        withEventData,
        avgSizeEstimate: total > 0 ? Math.round(totalSizeEstimate / total) : 0
      };
      
      console.log('✅ Estatísticas calculadas:', stats);
      
      return stats;
      
    } catch (error) {
      console.error('💥 Erro crítico ao calcular estatísticas:', error);
      throw error;
    }
  }
  
  /**
   * 🧹 Limpeza automática de logs antigos
   */
  static async cleanupOldLogs(hoursToKeep: number = 24): Promise<{
    deletedCount: number;
    success: boolean;
  }> {
    console.log(`🧹 OptimizedWhatsAppLogsService: Limpando logs > ${hoursToKeep}h...`);
    
    try {
      const cutoff = new Date(Date.now() - hoursToKeep * 60 * 60 * 1000).toISOString();
      
      const { count, error } = await supabase
        .from('whatsapp_log_events')
        .delete({ count: 'exact' })
        .lt('created_at', cutoff);
      
      if (error) {
        console.error('❌ Erro na limpeza de logs:', error);
        throw error;
      }
      
      console.log(`✅ Limpeza concluída: ${count} logs removidos`);
      
      return {
        deletedCount: count || 0,
        success: true
      };
      
    } catch (error) {
      console.error('💥 Erro crítico na limpeza de logs:', error);
      return {
        deletedCount: 0,
        success: false
      };
    }
  }
  
  /**
   * 📡 Subscription para eventos em tempo real (dados leves)
   */
  static subscribeToLogEvents(
    callback: (event: WhatsAppLogEvent) => void,
    filters: { userId?: string; integrationId?: string } = {}
  ) {
    console.log('📡 OptimizedWhatsAppLogsService: Iniciando subscription...', filters);
    
    let retryCount = 0;
    let retryTimeout: NodeJS.Timeout | null = null;
    
    const setupChannel = () => {
      const channel = supabase
        .channel('whatsapp-log-events-optimized')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'whatsapp_log_events',
            // Aplicar filtros se fornecidos
            ...(filters.userId && { filter: `user_id=eq.${filters.userId}` })
          },
          (payload) => {
            console.log('📨 Novo evento de log (otimizado):', {
              id: payload.new?.id,
              event_type: payload.new?.event_type,
              has_event_data: payload.new?.has_event_data
            });
            
            if (payload.new) {
              callback(payload.new as WhatsAppLogEvent);
            }
          }
        )
        .subscribe((status) => {
          console.log('📡 Status subscription logs otimizado:', status);
          
          if (status === 'SUBSCRIBED') {
            retryCount = 0;
            console.log('✅ Logs subscription connected');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.warn('⚠️ Logs subscription failed, scheduling retry...');
            scheduleRetry();
          }
        });
      
      return channel;
    };
    
    const scheduleRetry = () => {
      if (retryCount >= 3) {
        console.error('❌ Max retry attempts reached for logs subscription');
        return;
      }
      
      const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
      retryCount++;
      
      retryTimeout = setTimeout(() => {
        console.log(`🔄 Retrying logs subscription (attempt ${retryCount})`);
        setupChannel();
      }, delay);
    };
    
    const channel = setupChannel();
    
    return () => {
      console.log('🔌 Desconectando subscription logs otimizado...');
      
      if (retryTimeout) {
        clearTimeout(retryTimeout);
        retryTimeout = null;
      }
      
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }
}