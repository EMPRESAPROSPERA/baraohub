// Stub types para módulo atendimento isolado
// Este arquivo fornece tipos básicos para evitar erros de compilação

export interface ChatConversation {
  id: string;
  status: 'aberta' | 'em_atendimento' | 'fechada' | 'finalizada';
  assigned_to?: string;
  tags?: string[];
  conv_status?: 'aberta' | 'em_atendimento' | 'fechada' | 'finalizada';
  conv_assigned_to?: string;
  conv_tags?: string[];
  conv_owner_id?: string;
  conv_channel?: string;
  conv_created_at?: string;
  channel?: string;
  client_phone?: string;
  user_id?: string;
  wa_instance_name?: string;
}

export interface ConversationMessage {
  id: string;
  content: string;
  msg_content?: string;
  created_at: string;
  conv_created_at?: string;
}

export interface WhatsAppIntegration {
  id: string;
  instance_name: string;
  status: string;
}

export interface SendMessageParams {
  conversationId: string;
  content: string;
  type?: string;
}

export interface TransferConversationParams {
  conversationId: string;
  targetUserId: string;
  reason?: string;
}

export interface PendingMessage {
  id: string;
  content: string;
  created_at: string;
  conv_created_at?: string;
}
