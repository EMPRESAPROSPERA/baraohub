export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  status: 'aberta' | 'em_atendimento' | 'finalizada' | 'direcionada_crm' | 'pending' | 'open' | 'assigned' | 'closed' | 'archived' | 'aguardando' | 'atribuida' | 'ativa' | 'fechada';
  assigned_to?: string;
  assigned_to_name?: string;
  channel: string;
  tags?: string[];
  last_message?: string;
  last_message_at?: string;
  last_contact: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  wa_instance_name?: string;
  wa_remote_jid?: string;
  deal_id?: string;
  priority?: number;
  is_waiting?: boolean;
  moved_to_crm?: boolean;
  moved_to_crm_at?: string;
  conversation_type?: 'individual' | 'group' | 'direct';
  conversation_category?: 'normal' | 'crm' | 'pos_venda';
  ai_active?: boolean;
  queue_position?: number;
  origin_number?: string;
  client_id?: string;
  negocio_id?: string;
  integration_id?: string;
  auto_assigned_seller_id?: string;
  seller_tag?: string;
  assigned_to_profile?: any;
  conversation_summary?: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  message: string;
  sender_type: 'client' | 'agent';
  sender_name?: string;
  timestamp: string;
  created_at: string;
  attachments: any;
  from_agent?: boolean;
  message_type?: string;
  read_at?: string;
  sent_via?: string;
}
