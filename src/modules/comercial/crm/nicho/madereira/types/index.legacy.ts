/**
 * Types globais da aplicação
 */

// Re-export core types
export * from '@/core/types';

// CRM Types
export interface Negocio {
  id: string;
  title: string;
  value: number;
  stage_id: string;
  customer_id?: string;
  customer_name?: string;
  status: 'open' | 'won' | 'lost';
  probability?: number;
  expected_close_date?: string;
  estimated_close_date?: string;
  notes?: string;
  description?: string;
  company_id?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  assigned_user?: {
    id: string;
    name: string;
    email?: string;
  };
  priority?: 'low' | 'medium' | 'high';
  stage?: {
    id: string;
    name: string;
    color?: string;
  };
  companies?: {
    id: string;
    name: string;
  };
}

export interface Funnel {
  id: string;
  name: string;
  description?: string;
  company_id?: string;
  created_at?: string;
  stages?: Stage[];
}

export interface Stage {
  id: string;
  name: string;
  order: number;
  funnel_id: string;
  color?: string;
  created_at?: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  document?: string;
  address?: string;
  company_id?: string;
  created_at?: string;
  updated_at?: string;
}

// Disparo Types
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
  funnel_id?: string;
  stage?: string;
  json_config?: Record<string, unknown>;
}
