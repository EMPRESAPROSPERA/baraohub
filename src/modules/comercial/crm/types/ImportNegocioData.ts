/**
 * Tipos para importação de negócios
 */

export interface ImportNegocioData {
  title: string;
  description?: string;
  value?: number;
  stage: string;
  priority?: string;
  estimated_close_date?: string;
  funnel_id: string;
  company_name?: string;
  company_phone?: string;
  company_email?: string;
}

