/**
 * Tipos relacionados a conversas do CRM
 */

export interface ChatConversation {
  id: string;
  client_name: string;
  client_phone: string;
  client_email?: string;
  negocio_id?: string;
  funnel_name?: string;
  stage_name?: string;
  channel: string;
  status: string;
  user_id: string;
  last_message: string;
  last_contact: string;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  assigned_to?: string;
  is_waiting?: boolean;
}


