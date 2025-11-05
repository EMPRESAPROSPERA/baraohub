// Hub central de tipos para o módulo de atendimento
export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  channel: string;
  status: 'aberta' | 'em_atendimento' | 'finalizada' | 'direcionada_crm' | 'pending' | 'open' | 'assigned' | 'closed' | 'archived' | 'aguardando' | 'atribuida' | 'ativa' | 'fechada';
  // Campos alternativos usados por componentes legados (opcionais) - MAPEADOS PARA COMPATIBILIDADE
  conv_status?: string;
  conv_category?: string;
  conv_channel?: string;
  conv_created_at?: string;
  conv_updated_at?: string;
  conv_last_message?: string;
  conv_last_message_at?: string;
  conv_last_contact_at?: string;
  conv_tags?: string[];
  conv_assigned_to?: string;
  conv_assigned_to_name?: string;
  conv_owner_id?: string;
  conv_priority?: number;
  conv_queue_position?: number;
  conv_is_waiting?: boolean;
  conv_origin_number?: string;
  crm_deal_id?: string;
  last_message?: string;
  last_message_at?: string;
  last_contact?: string;
  tags?: string[];
  assigned_to?: string;
  assigned_to_name?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_waiting?: boolean;
  queue_position?: number;
  priority?: number;
  company_name?: string;
  company_phone?: string;
  company_email?: string;
  position?: string;
  wa_instance_name?: string;
  conversation_summary?: string;
  conversation_category?: string;
  client_id?: string;
  // Campos de informações de lead
  lead_origin?: string;
  lead_category?: 'imovel' | 'automovel' | 'seguros' | 'plano_saude';
  negotiation_value?: number;
  negocio_id?: string;
  wa_remote_jid?: string;
  deal_id?: string;
  moved_to_crm?: boolean;
  moved_to_crm_at?: string;
  conversation_type?: 'individual' | 'group' | 'direct';
  ai_active?: boolean;
  origin_number?: string;
  integration_id?: string;
  auto_assigned_seller_id?: string;
  seller_tag?: string;
  assigned_to_profile?: any;
  unread_count?: number;
  last_read_at?: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  message: string;
  sender_type: 'agent' | 'client';
  timestamp: string;
  created_at: string;
  message_type?: 'text' | 'image' | 'file' | 'audio';
  media_url?: string;
  is_read?: boolean;
  sender_name?: string;
  attachments?: any;
  from_agent?: boolean;
  read_at?: string;
  sent_via?: string;
  wa_timestamp?: number;
}

export interface SendMessagePayload {
  instance: string;
  number: string;
  text: string;
  delay?: number;
}

export interface SendMessageResponse {
  success: boolean;
  messageId?: string;
  id?: string;
  data?: {
    messageId?: string;
  };
}

export interface SendMessageParams {
  conversationId: string;
  message: string;
  messageType?: 'text' | 'image' | 'file' | 'audio';
  senderType?: 'client' | 'agent';
  attachments?: any;
}

export interface TransferConversationParams {
  conversationId: string;
  targetUserId?: string;
  toUserId?: string;
  newUserId?: string;
  currentUserId?: string;
  fromUserId?: string;
  reason?: string;
  clientName?: string;
}

export interface WhatsAppIntegration {
  id: string;
  instance_name: string;
  api_key: string;
  is_active: boolean;
}

export interface EvolutionAPIStatus {
  isConfigured: boolean;
  isConnected: boolean;
  isOperating: boolean;
  lastCheck?: Date;
}

// Type guard para EvolutionAPIStatus
export const isEvolutionStatus = (status: any): status is EvolutionAPIStatus => {
  return typeof status === 'object' && status !== null && 
         'isConfigured' in status && 'isConnected' in status && 'isOperating' in status;
};
