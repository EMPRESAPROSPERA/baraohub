// Common types for the atendimento module
export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  channel: string;
  status: string;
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
  negocio_id?: string;
  wa_remote_jid?: string;
  first_message_at?: string | null;
  last_in_at?: string | null;
  last_out_at?: string | null;
  msg_total?: number;
  msg_in?: number;
  msg_out?: number;
  wa_instance_jid_key?: string | null;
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
  key?: string;
}

export interface SendMessageParams {
  conversationId: string;
  message: string;
  messageType?: 'text' | 'image' | 'file' | 'audio';
}

export interface TransferConversationParams {
  conversationId: string;
  targetUserId: string;
  currentUserId?: string;
  reason?: string;
}

export interface WhatsAppIntegration {
  id: string;
  instance_name: string;
  api_key: string;
  is_active: boolean;
}
