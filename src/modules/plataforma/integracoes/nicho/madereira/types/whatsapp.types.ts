
export interface WhatsAppIntegration {
  id: string;
  user_id: string;
  instance_name: string;
  api_key: string;
  api_url: string;
  webhook_url?: string;
  is_connected: boolean;
  is_active: boolean;
  auto_reply: boolean;
  auto_reply_message?: string;
  business_hours_enabled: boolean;
  business_hours_start: string;
  business_hours_end: string;
  connection_status: string;
  last_connection_check: string;
  evolution_settings?: unknown;
  webhook_config?: unknown;
  created_at: string;
  updated_at: string;
  import_source?: string | null;
  setup_completed?: boolean;
}

export interface EvolutionSettings {
  reject_call: boolean;
  msg_call: string;
  groups_ignore: boolean;
  always_online: boolean;
  read_messages: boolean;
  read_status: boolean;
  sync_full_history: boolean;
}

export interface WebhookConfig {
  url: string;
  byEvents: boolean;
  base64: boolean;
  events: string[];
}

export interface ContactData {
  contacts: unknown[];
  total: number;
  imported: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

export interface MessageData {
  total: number;
  imported: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}
