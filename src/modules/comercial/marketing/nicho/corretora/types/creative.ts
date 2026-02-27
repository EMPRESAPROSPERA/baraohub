/**
 * Tipos para criativos de campanha
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

export type WorkflowStatus = 
  | 'planejamento'
  | 'pronto_para_desenvolvimento'
  | 'em_desenvolvimento'
  | 'pronto_para_aprovacao'
  | 'aprovado_marketing'
  | 'publicado';

export type CopyStatus = 'rascunho' | 'revisao' | 'aprovado' | 'rejeitado';
export type MidiaStatus = 'rascunho' | 'revisao' | 'aprovado' | 'rejeitado';
export type PublicationStatus = 'nao_publicado' | 'publicando' | 'publicado' | 'erro';

export interface CampaignCreative {
  id: string;
  campaign_id: string;
  ad_name: string;
  ad_number: number;
  copy_text?: string;
  media_url?: string;
  workflow_status: WorkflowStatus;
  copy_status: CopyStatus;
  midia_status: MidiaStatus;
  publication_status: PublicationStatus;
  is_active: boolean;
  performance_data?: unknown;
  meta_campaign_id?: string | null;
  meta_adset_id?: string | null;
  meta_creative_id?: string | null;
  published_to_meta_at?: string | null;
  user_id: string;
  hub_company_id?: string;
  created_at: string;
  updated_at: string;
}

