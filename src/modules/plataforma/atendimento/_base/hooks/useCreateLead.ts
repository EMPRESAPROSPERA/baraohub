/**
 * Hook para criar leads manualmente
 * @deprecated Use useCreateContact from @/modules/comercial/_base/hooks instead
 * 
 * Este hook é um wrapper de compatibilidade que mapeia os campos antigos
 * para o novo formato unificado de contatos.
 */

import { type ContactStatus, type CreateContactData, useCreateContact } from '@/modules/comercial/_base/hooks';

export interface CreateLeadData {
  name: string; // OBRIGATÓRIO
  email?: string;
  phone?: string;
  source?: string;
  status?: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  interest?: string;
  budget_range?: string;
  assigned_to?: string;
  notes?: string;
}

/**
 * Mapeia status antigo para novo status unificado
 */
const mapOldStatusToNew = (oldStatus?: string): ContactStatus => {
  const statusMap: Record<string, ContactStatus> = {
    'new': 'prospect',
    'contacted': 'lead',
    'qualified': 'qualified',
    'converted': 'customer',
    'lost': 'lost',
  };
  return statusMap[oldStatus || 'new'] || 'prospect';
};

/**
 * Mapeia source antigo para novo formato
 */
const mapSource = (source?: string): string => {
  if (!source) return 'manual';
  const sourceMap: Record<string, string> = {
    'Manual': 'manual',
    'WhatsApp': 'whatsapp',
    'Google Ads': 'google_ads',
    'Meta Ads': 'meta_ads',
    'Landing Page': 'landing_page',
    'Indicação': 'referral',
    'Outros': 'other',
  };
  return sourceMap[source] || source.toLowerCase().replace(/\s+/g, '_');
};

/**
 * Hook wrapper para compatibilidade - redireciona para useCreateContact
 */
export const useCreateLead = () => {
  const createContact = useCreateContact();

  return {
    ...createContact,
    mutateAsync: async (leadData: CreateLeadData) => {
      // Converter CreateLeadData para CreateContactData
      const contactData: CreateContactData = {
        name: leadData.name,
        email: leadData.email,
        phone: leadData.phone,
        source: mapSource(leadData.source) as unknown,
        status: mapOldStatusToNew(leadData.status),
        interest: leadData.interest,
        budget_range: leadData.budget_range,
        assigned_to: leadData.assigned_to,
        notes: leadData.notes,
      };

      return createContact.mutateAsync(contactData);
    },
  };
};

