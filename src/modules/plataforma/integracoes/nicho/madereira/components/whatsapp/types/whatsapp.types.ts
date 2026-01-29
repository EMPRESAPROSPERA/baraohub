export interface WhatsAppConfig {
  instance_name: string;
  api_key: string;
  api_url: string;
  webhook_url: string;
  auto_reply: boolean;
  auto_reply_message: string;
  business_hours_enabled: boolean;
  business_hours_start: string;
  business_hours_end: string;
  is_connected: boolean;
  hub_company_id: string | null;
  scope_set_id: string | null;
  is_global: boolean;
  effective_scope: 'global' | 'per_company' | 'per_unit' | 'hybrid';
}

export interface EvolutionSettings {
  reject_call: boolean;
  msg_call: string;
  groups_ignore: boolean;
  always_online: boolean;
  read_messages: boolean;
}

export interface WebhookConfig {
  url: string;
  base64: boolean;
  events: string[];
}

export interface Contact {
  id: string;
  ev_profile_pic_url?: string;
  ev_push_name?: string;
  ev_remote_jid: string;
  ev_is_group?: boolean;
  is_active?: boolean;
}

export interface ContactData {
    total: number;
    imported: number;
    status: 'pending' | 'processing' | 'completed' | 'error';
    contacts?: Contact[];
}

export interface MessageData {
    total: number;
    imported: number;
    status: 'pending' | 'processing' | 'completed' | 'error';
}

export interface WhatsAppIntegration {
  id: string;
  instance_name: string;
  api_url: string;
  is_connected: boolean;
  created_at: string;
  is_active: boolean;
  import_source?: string;
  setup_completed?: boolean;
}
