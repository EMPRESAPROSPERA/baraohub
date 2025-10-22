import { useState, useEffect, useCallback } from 'react';
import { useSupabase } from '@/hooks/useSupabase';
import { useActiveInstance } from '@/modules/configuracoes/hooks/useActiveInstance';
import { debug } from '@/core/debug-control';

interface LiveClientState {
  isConnected: boolean;
  channel: any;
}

export const useLiveClient = (): LiveClientState => {
  const { supabase } = useSupabase();
  const { instance } = useActiveInstance();
  const [isConnected, setIsConnected] = useState(false);
  const [channel, setChannel] = useState<any>(null);

  // 🔄 Configurar subscription
  const setupSubscription = useCallback(async () => {
    try {
      debug.realtime('🔄 Setting up live WhatsApp subscription...');
      
      if (!supabase || !instance) {
        debug.realtime('❌ Supabase ou instância não disponível');
        return;
      }

      const channel = supabase
        .channel(`wa:${instance}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'whatsapp_messages',
          filter: `instance=eq.${instance}`
        }, (payload: any) => {
          debug.realtime('📡 Nova mensagem recebida via subscription', payload);
          // handleNewMessage(payload);
        })
        .on('presence', { event: 'sync' }, () => {
          debug.realtime('👥 Presence sync');
        })
        .on('presence', { event: 'join' }, ({ key, newPresences }: any) => {
          debug.realtime('👋 Usuário entrou', { key, newPresences });
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }: any) => {
          debug.realtime('👋 Usuário saiu', { key, leftPresences });
        });

      await channel.subscribe((status: string) => {
        debug.realtime('📡 Live channel status:', status);
        
        if (status === 'SUBSCRIBED') {
          debug.realtime('✅ Live channel synced');
          setIsConnected(true);
        } else if (status === 'CHANNEL_ERROR') {
          debug.realtime('❌ Live channel error');
          setIsConnected(false);
        }
      });

      setChannel(channel);
      
    } catch (error) {
      debug.realtime('❌ Erro ao configurar subscription', error);
    }
  }, [supabase, instance]);

  // 🧹 Cleanup ao desmontar
  useEffect(() => {
    setupSubscription();
    
    return () => {
      if (channel) {
        channel.unsubscribe();
        debug.realtime('🔌 Live channel unsubscribed');
      }
    };
  }, [setupSubscription, channel]);

  return { isConnected, channel };
};

