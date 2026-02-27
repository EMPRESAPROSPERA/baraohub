/**
 * Hook para buscar leads/deals comerciais
 * @deprecated Use useContacts from @/modules/comercial/_base/hooks instead
 */

import { type Contact, useContacts } from '@/modules/comercial/_base/hooks';

/**
 * @deprecated Use Contact from @/modules/comercial/_base/hooks
 */
export interface CommercialLead {
  id: string;
  title: string;
  description: string | null;
  stage: string;
  value: number | null;
  priority: string | null;
  assigned_to: string;
  company_id: string | null;
  client_data: unknown | null;
  created_at: string | null;
  updated_at: string | null;
  created_by: string;
  funnel_id: string;
  estimated_close_date: string | null;
  actual_close_date: string | null;
  tags: string[] | null;
  type: string | null;
}

/**
 * Hook wrapper para compatibilidade - redireciona para useContacts
 * @deprecated Use useContacts from @/modules/comercial/_base/hooks instead
 */
export const useCommercialLeads = (companyId?: string | null) => {
  // Usar hook unificado, filtrando apenas status relevantes para CRM
  const contactsQuery = useContacts({
    status: ['prospect', 'lead', 'qualified', 'opportunity', 'proposal', 'negotiation', 'customer', 'lost'],
  });

  // Mapear Contact para CommercialLead (compatibilidade)
  return {
    ...contactsQuery,
    data: contactsQuery.data?.map(contact => ({
      id: contact.id,
      title: contact.name,
      description: contact.notes,
      stage: contact.status,
      value: contact.estimated_value,
      priority: contact.priority,
      assigned_to: contact.assigned_to || '',
      company_id: contact.company_id,
      client_data: {
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
        document: contact.document,
        source: contact.source,
        interest: contact.interest,
        budget_range: contact.budget_range,
      },
      created_at: contact.created_at,
      updated_at: contact.updated_at,
      created_by: contact.owner_id || contact.assigned_to || '',
      funnel_id: contact.metadata?.funnel_id || '',
      estimated_close_date: null,
      actual_close_date: contact.converted_at,
      tags: contact.tags,
      type: contact.entity_type,
    })) as CommercialLead[] | undefined,
  };
};
