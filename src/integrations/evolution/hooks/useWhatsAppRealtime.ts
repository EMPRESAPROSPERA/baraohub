import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { WhatsAppIntegration, WhatsAppMetrics } from './useWhatsAppIntegration';

/**
 * Hook for real-time WhatsApp monitoring and subscriptions
 * Migrated from src/hooks/useWhatsAppRealtime.ts to centralize in module
 */
export const useWhatsAppRealtime = () => {
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  useEffect(() => {
    console.log('🔄 Iniciando subscriptions real-time WhatsApp...');
    setRealtimeStatus('connecting');

    // Subscription para mudanças na integração WhatsApp
    const integrationChannel = supabase
      .channel('whatsapp-integration-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_integrations'
        },
        (payload) => {
          console.log('📱 Mudança na integração WhatsApp:', payload);
          setLastUpdate(new Date());
          
          // Disparar evento customizado para atualizar components
          window.dispatchEvent(new CustomEvent('whatsapp-integration-update', {
            detail: payload
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_metrics'
        },
        (payload) => {
          console.log('📊 Mudança nas métricas WhatsApp:', payload);
          setLastUpdate(new Date());
          
          window.dispatchEvent(new CustomEvent('whatsapp-metrics-update', {
            detail: payload
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'whatsapp_log_events'
        },
        (payload) => {
          console.log('📝 Novo evento WhatsApp (otimizado):', {
            id: payload.new?.id,
            event_type: payload.new?.event_type,
            message: payload.new?.message,
            has_event_data: payload.new?.has_event_data
          });
          setLastUpdate(new Date());
          
          window.dispatchEvent(new CustomEvent('whatsapp-log-update', {
            detail: payload
          }));
        }
      )
      .subscribe((status) => {
        console.log('📡 Status subscription WhatsApp:', status);
        setRealtimeStatus(status === 'SUBSCRIBED' ? 'connected' : 'disconnected');
      });

    // Subscription para conversas em tempo real
    const conversationChannel = supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations'
        },
        (payload) => {
          console.log('💬 Mudança na conversa:', payload);
          setLastUpdate(new Date());
          
          window.dispatchEvent(new CustomEvent('conversation-update', {
            detail: payload
          }));
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'conversation_messages'
        },
        (payload) => {
          console.log('💌 Nova mensagem:', payload);
          setLastUpdate(new Date());
          
          window.dispatchEvent(new CustomEvent('new-message', {
            detail: payload
          }));
        }
      )
      .subscribe();

    return () => {
      console.log('🔌 Desconectando subscriptions WhatsApp...');
      supabase.removeChannel(integrationChannel);
      supabase.removeChannel(conversationChannel);
    };
  }, []);

  return {
    realtimeStatus,
    lastUpdate,
    isConnected: realtimeStatus === 'connected'
  };
};
