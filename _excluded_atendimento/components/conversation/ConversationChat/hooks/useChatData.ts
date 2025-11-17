/**
 * Hook privado para carregar dados do chat
 */
import { useConversationMessages } from '@/modules/crm/comercial/atendimento/hooks/useConversationMessages';
import { useAvailableFunnels } from '@/modules/crm/comercial/crm/hooks/useAvailableFunnels';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

export const useChatData = (conversation: ChatConversation | null) => {
  const { data: messages = [], isLoading } = useConversationMessages(conversation?.id || '');
  const { data: funnels } = useAvailableFunnels();
  const { integrations } = useWhatsAppIntegration();
  
  // Implementar fallback inteligente para instância
  const instanceConfig = conversation?.wa_instance_name 
    ? integrations?.find(i => i.instance_name === conversation.wa_instance_name) ||
      integrations?.find(i => i.is_connected && i.is_active)
    : integrations?.find(i => i.is_connected);

  return {
    messages,
    isLoading,
    funnels,
    integrations,
    instanceConfig,
  };
};


