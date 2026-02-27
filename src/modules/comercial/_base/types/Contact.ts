/**
 * Tipos para a tabela unificada de contatos
 */

export type ContactStatus = 
  | 'prospect'      // Contato inicial (ex: lead novo)
  | 'lead'          // Lead qualificado
  | 'qualified'     // Qualificado para proposta
  | 'opportunity'   // Oportunidade em negociação
  | 'proposal'      // Proposta enviada
  | 'negotiation'   // Em negociação
  | 'customer'      // Cliente (ganho)
  | 'lost'          // Perdido
  | 'inactive';     // Inativo

export type EntityType = 'PF' | 'PJ' | 'CONTACT';
export type AttributeType = 'phone' | 'email' | 'social' | 'address_extra' | 'custom';

export interface ContactAttribute {
  id: string;
  contact_id: string;
  attr_type: AttributeType;
  attr_label: string;
  attr_value: string;
  is_primary: boolean;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
}

export type Priority = 'low' | 'medium' | 'high';

export type ContactSource = 
  | 'whatsapp' 
  | 'google_ads' 
  | 'meta_ads' 
  | 'landing_page' 
  | 'manual' 
  | 'referral'
  | 'import'
  | 'other';

export interface Contact {
  id: string;
  
  // Dados Básicos
  name: string;
  email: string | null;
  phone: string | null;
  document: string | null;
  entity_type: EntityType;
  
  // Endereço
  address: string | null;
  street_type: string | null;
  street_name: string | null;
  number: string | null;
  block: string | null;
  lot: string | null;
  neighborhood: string | null;
  condominium: string | null;
  km: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  
  // Status e Classificação
  status: ContactStatus;
  
  // Relações (Enterprise Gold)
  related_pj_id: string | null;
  attributes?: ContactAttribute[];
  
  // Origem e Rastreamento
  source: ContactSource | null;
  campaign_id: string | null;
  landing_page_id: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  
  // Interesse e Orçamento
  interest: string | null;
  budget_range: string | null;
  estimated_value: number | null;
  
  // Atribuição
  assigned_to: string | null;
  owner_id: string | null;
  
  // Prioridade
  priority: Priority;
  
  // Notas e Observações
  notes: string | null;
  tags: string[] | null;
  
  // Relacionamentos Multi-Tenant
  hub_company_id: string;
  hub_unit_id: string | null;
  company_id: string | null; // Legacy
  scope_set_id: string | null;
  
  // Metadados
  metadata: Record<string, unknown> | null;
  
  // Campos WhatsApp (quando source = 'whatsapp')
  whatsapp_contact_id: string | null;
  ev_id: string | null;
  ev_remote_jid: string | null; // JID do WhatsApp
  ev_instance_id: string | null;
  ev_is_group: boolean | null;
  ev_is_saved: boolean | null;
  ev_type: string | null;
  
  // Timestamps
  created_at: string;
  updated_at: string;
  last_contact_at: string | null;
  converted_at: string | null;
  
  // Flags
  is_active: boolean;
  is_global: boolean;
  effective_scope: string;
}

export interface CreateContactData {
  name: string; // OBRIGATÓRIO
  email?: string;
  phone?: string;
  document?: string;
  entity_type?: EntityType;
  status?: ContactStatus;
  source?: ContactSource;
  campaign_id?: string;
  landing_page_id?: string;
  interest?: string;
  budget_range?: string;
  estimated_value?: number;
  assigned_to?: string;
  owner_id?: string;
  priority?: Priority;
  notes?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  attributes?: Partial<ContactAttribute>[];
  // Enterprise Gold
  related_pj_id?: string;
  // Endereço
  address?: string;
  street_type?: string;
  street_name?: string;
  number?: string;
  complement?: string;
  block?: string;
  lot?: string;
  neighborhood?: string;
  condominium?: string;
  km?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  reference?: string;
  // UTM
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  // Campos WhatsApp (quando source = 'whatsapp')
  whatsapp_contact_id?: string;
  ev_id?: string;
  ev_remote_jid?: string; // JID do WhatsApp
  ev_instance_id?: string;
  ev_is_group?: boolean;
  ev_is_saved?: boolean;
  ev_type?: string;
}

export interface UpdateContactData extends Partial<CreateContactData> {
  id: string;
}

export interface ContactFilters {
  status?: ContactStatus | ContactStatus[];
  source?: ContactSource | ContactSource[];
  assigned_to?: string;
  priority?: Priority | Priority[];
  entity_type?: EntityType | EntityType[];
  search?: string; // Busca em name, email, phone, document
  hub_company_id?: string;
  hub_unit_id?: string;
  tags?: string[];
  created_from?: string;
  created_to?: string;
}

export interface ContactStats {
  total: number;
  prospect: number;
  lead: number;
  qualified: number;
  opportunity: number;
  proposal: number;
  negotiation: number;
  customer: number;
  lost: number;
  inactive: number;
}

