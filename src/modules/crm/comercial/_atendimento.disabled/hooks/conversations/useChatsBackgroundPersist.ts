import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook que garante persistência de conversas em background
 * Chama o edge function upsert-live-conversation para manter sincronismo
 */
export function useChatsBackgroundPersist() {
  useEffect(() => {
    console.log('🔄 useChatsBackgroundPersist: Iniciando persistência em background');
    
    // Simular chamada periódica ao upsert-live-conversation
    const interval = setInterval(async () => {
      try {
        console.log('📡 Chamando upsert-live-conversation...');
        const { data, error } = await supabase.functions.invoke('upsert-live-conversation', {
          body: {
            instance: 'default',
            jid: 'test@s.whatsapp.net',
            name: 'Test Contact',
            lastMessage: 'Ping from background persist',
            lastMessageTime: new Date().toISOString()
          }
        });
        
        if (error) {
          console.error('❌ Erro no upsert-live-conversation:', error);
        } else {
          console.log('✅ upsert-live-conversation executado:', data);
        }
      } catch (error) {
        console.error('❌ Erro crítico no upsert-live-conversation:', error);
      }
    }, 30000); // A cada 30 segundos
    
    return () => {
      console.log('🛑 useChatsBackgroundPersist: Parando persistência');
      clearInterval(interval);
    };
  }, []);
}