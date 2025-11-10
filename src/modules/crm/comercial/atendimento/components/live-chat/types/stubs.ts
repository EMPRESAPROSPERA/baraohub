// STUB: Tipos do módulo atendimento isolado

export interface WhatsAppMessage {
  id: string;
  wa_timestamp?: number;
  whatsapp_timestamp?: number;
  msg_content?: string;
  sender_is_agent?: boolean;
  [key: string]: any;
}

export interface WhatsAppInstance {
  id: string;
  conv_status?: string;
  [key: string]: any;
}

export interface DebugResult {
  conv_status?: string;
  [key: string]: any;
}
