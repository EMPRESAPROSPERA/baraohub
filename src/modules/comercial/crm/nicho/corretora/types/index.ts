/**
 * Types do módulo CRM - Nicho Corretora
 */

export interface Deal {
  id: string;
  title: string;
  description?: string;
  value?: number;
  stage: string;
  funnel_id: string;
  hub_company_id?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CRM {
  deals: Deal[];
}
