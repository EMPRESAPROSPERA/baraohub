/**
 * Hook privado para gerenciar dados do lead/cliente
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ChatConversation } from '@/modules/plataforma/atendimento/_base/types';

interface ClientData {
  id: string;
  name: string;
  email: string;
  document: string;
  pf: boolean;
  pj: boolean;
}

export const useLeadData = (conversation: ChatConversation) => {
  const [client, setClient] = useState<ClientData | null>(null);
  const [clientLoading, setClientLoading] = useState(false);

  // Carregar cliente da conversa
  useEffect(() => {
    let mounted = true;
    
    async function loadClient() {
      if (!conversation.client_id) {
        setClient(null);
        return;
      }
      
      setClientLoading(true);
      
      const { data, error } = await (supabase as unknown)
        .from('mod_comercial_atendimento_clients')
        .select('id, name, email, document, pf, pj')
        .eq('id', conversation.client_id)
        .maybeSingle();
      
      if (mounted) {
        if (!error && data) {
          setClient(data);
        } else {
          setClient(null);
        }
        setClientLoading(false);
      }
    }
    
    loadClient();
    
    return () => {
      mounted = false;
    };
  }, [conversation.client_id]);

  return {
    client,
    clientLoading,
    setClient,
  };
};


