
export interface CreativeComment {
  id: string;
  creative_id: string;
  user_id: string;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface CampaignCreative {
  id: string;
  campaign_id: string;
  user_id: string;
  ad_name: string;
  copy_text?: string;
  media_url?: string;
  workflow_status: 'planejamento' | 'pronto_para_desenvolvimento' | 'em_desenvolvimento' | 'pronto_para_aprovacao' | 'aprovado_marketing' | 'publicado';
  is_active: boolean;
  priority: number;
  ad_number: number;
  meta_ad_id?: string;
  meta_campaign_id?: string;
  meta_adset_id?: string;
  meta_creative_id?: string;
  publication_status: 'nao_publicado' | 'publicado' | 'pausado' | 'rejeitado' | 'publicado_meta';
  approved_at?: string;
  published_at?: string;
  created_at: string;
  updated_at: string;
  // Novos campos
  pdf_planejamento_url?: string;
  notas_estrategicas?: string;
  publico_alvo?: string;
  copy_status: 'rascunho' | 'em_revisao' | 'finalizado';
  midia_status: 'rascunho' | 'em_revisao' | 'finalizado';
  legenda_post?: string;
  referencias_links?: string;
  referencia_images?: string[];
  comentarios?: string;
  aprovado_por?: string;
  data_aprovacao?: string;
  arquivos_briefing?: string[];
  // Additional fields that were missing
  briefing_link?: string;
  performance_data?: unknown;
  published_to_meta_at?: string;
}

export type CreativeStatus = 'planejamento' | 'pronto_para_desenvolvimento' | 'em_desenvolvimento' | 'pronto_para_aprovacao' | 'aprovado_marketing' | 'publicado';

export const STATUS_LABELS: Record<CreativeStatus, string> = {
  planejamento: 'Planejamento',
  pronto_para_desenvolvimento: 'Pronto para Desenvolvimento',
  em_desenvolvimento: 'Em Desenvolvimento',
  pronto_para_aprovacao: 'Pronto para Aprovação',
  aprovado_marketing: 'Aprovado Marketing',
  publicado: 'Publicado'
};

export const STATUS_COLORS: Record<CreativeStatus, string> = {
  planejamento: 'bg-gray-100 text-gray-800',
  pronto_para_desenvolvimento: 'bg-blue-100 text-blue-800',
  em_desenvolvimento: 'bg-yellow-100 text-yellow-800',
  pronto_para_aprovacao: 'bg-purple-100 text-purple-800',
  aprovado_marketing: 'bg-green-100 text-green-800',
  publicado: 'bg-emerald-100 text-emerald-800'
};
