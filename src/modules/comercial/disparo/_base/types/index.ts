/**
 * Types do Módulo Disparo em Massa
 */

export interface ProcessedLead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: 'pending' | 'sent' | 'failed' | 'delivered' | 'read';
  tags?: string[];
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  // Campos do Excel (formato legado)
  NOME?: string;
  TELEFONE?: string;
  EMAIL?: string;
  PRODUTO?: string;
  STATUS?: string;
  RESPONSAVEL?: string;
  MOTIVO?: string;
  ESTADO?: string;
  CIDADE?: string;
  OBS?: string;
}

export interface CampaignData {
  id: string;
  name: string;
  description?: string;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
  message_template?: string;
  message?: string;
  media_url?: string;
  image_url?: string;
  video_url?: string;
  leads: ProcessedLead[];
  scheduled_at?: string;
  started_at?: string;
  completed_at?: string;
  total_leads: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  failed_count: number;
  company_id?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  // Campos adicionais para campanhas
  funnel_id?: string;
  stage?: string;
  json_config?: Record<string, unknown>;
}

export interface DispatchResult {
  success: boolean;
  leadId: string;
  messageId?: string;
  error?: string;
  timestamp: string;
}

export interface BulkDispatchOptions {
  campaignId: string;
  delay?: number;
  batchSize?: number;
  retryFailed?: boolean;
}

export interface LeadImportResult {
  total: number;
  imported: number;
  duplicates: number;
  errors: string[];
  leads: ProcessedLead[];
}
