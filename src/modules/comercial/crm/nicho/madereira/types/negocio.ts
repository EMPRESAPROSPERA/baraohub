/**
 * Tipos relacionados a Negócios (Deals)
 * Centralizados para uso em todo módulo CRM
 */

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

