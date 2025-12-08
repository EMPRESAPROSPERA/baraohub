/**
 * Tipos relacionados a Clientes
 * Centralizados para uso em todo módulo CRM
 */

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

