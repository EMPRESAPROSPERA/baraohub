/**
 * Tipos do módulo Atendimento
 */

export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  status: 'open' | 'pending' | 'active' | 'assigned' | 'resolved' | 'closed' | 'archived' | 'aberta' | 'aguardando' | 'atribuida' | 'ativa' | 'fechada' | 'finalizada' | 'direcionada_crm';
  assigned_to: string | null;
  assigned_to_name?: string;
  channel: string;
  tags: string[] | null;
  last_message: string | null;
  last_contact: string;
  last_message_at: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
  is_waiting: boolean;
  priority: number;
  queue_position: number | null;
  origin_number: string | null;
  client_id: string | null;
  negocio_id: string | null;
  instance_id: string | null; // ID da instância WhatsApp (UUID)
  whatsapp_id: string | null; // ID unificado (instance|jid)
  wa_instance_name: string | null;
  wa_remote_id?: string | null;
  wa_remote_jid: string | null;
  wa_remote_lid?: string | null;
  wa_push_name?: string | null;
  metadata?: unknown;
  moved_to_crm: boolean;
  moved_to_crm_at: string | null;
  conversation_type: 'individual' | 'group';
  conversation_category?: 'normal' | 'crm' | 'pos_venda';
  ai_active?: boolean;
  
  // Novos campos do sistema de vendedores
  integration_id: string | null;
  auto_assigned_seller_id: string | null;
  seller_tag: string | null;
  
  // Campos do banco (com prefixo conv_)
  conv_status?: string;
  conv_assigned_to?: string | null;
  conv_tags?: string[] | null;
  conv_last_message_at?: string | null;
  conv_created_at?: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  message: string;
  sender_type: 'client' | 'agent';
  sender_name: string | null;
  timestamp: string;
  created_at: string;
  from_agent: boolean;
  read_at: string | null;
  sent_via: string;
  message_type: string;
  attachments: unknown;
  wa_timestamp: number | null;
  msg_content?: string;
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
  companyId?: string;
}

