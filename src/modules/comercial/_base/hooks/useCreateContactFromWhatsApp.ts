/**
 * Hook para criar contato comercial a partir de um contato WhatsApp
 */

import { useCreateContact } from './useContacts';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { CreateContactData } from '../types/Contact';

interface WhatsAppContact {
  id: string;
  ev_id: string;
  ev_remote_jid: string;
  ev_push_name: string | null;
  ev_profile_pic_url: string | null;
  ev_instance_id: string | null;
  ev_is_group: boolean | null;
  ev_is_saved: boolean | null;
  ev_type: string | null;
  instance_id: string;
  instance_name?: string | null;
}

/**
 * Hook para criar contato comercial a partir de um contato WhatsApp
 * 
 * @example
 * ```tsx
 * const createFromWhatsApp = useCreateContactFromWhatsApp();
 * 
 * createFromWhatsApp.mutate(whatsappContact, {
 *   onSuccess: (contact) => {
 *     console.log('Contato criado:', contact);
 *   }
 * });
 * ```
 */
export const useCreateContactFromWhatsApp = () => {
  const createContact = useCreateContact();

  return {
    ...createContact,
    mutate: (whatsappContact: WhatsAppContact, additionalData?: Partial<CreateContactData>, options?: Parameters<typeof createContact.mutate>[1]) => {
      // Extrair telefone do JID (formato: 5511999999999@s.whatsapp.net)
      const phoneMatch = whatsappContact.ev_remote_jid.match(/^(\d+)@/);
      const phone = phoneMatch ? phoneMatch[1] : null;

      // Preparar dados do contato comercial
      const contactData: CreateContactData = {
        name: whatsappContact.ev_push_name || 'Contato WhatsApp',
        phone: phone || undefined,
        source: 'whatsapp',
        status: 'prospect',
        // Campos WhatsApp
        whatsapp_contact_id: whatsappContact.id,
        ev_id: whatsappContact.ev_id,
        ev_remote_jid: whatsappContact.ev_remote_jid,
        ev_instance_id: whatsappContact.ev_instance_id || whatsappContact.instance_id,
        ev_is_group: whatsappContact.ev_is_group || false,
        ev_is_saved: whatsappContact.ev_is_saved || false,
        ev_type: whatsappContact.ev_type || null,
        // Metadados adicionais
        metadata: {
          whatsapp: {
            profile_pic_url: whatsappContact.ev_profile_pic_url,
            instance_name: whatsappContact.instance_name,
            created_from_whatsapp: true,
          },
          ...additionalData?.metadata,
        },
        // Dados adicionais opcionais (Enterprise Gold)
        entity_type: additionalData?.entity_type || (whatsappContact.ev_is_group ? 'PJ' : 'PF'),
        related_pj_id: additionalData?.related_pj_id,
        attributes: additionalData?.attributes,
        ...additionalData,
      };

      return createContact.mutate(contactData, options);
    },
    mutateAsync: async (whatsappContact: WhatsAppContact, additionalData?: Partial<CreateContactData>) => {
      // Extrair telefone do JID
      const phoneMatch = whatsappContact.ev_remote_jid.match(/^(\d+)@/);
      const phone = phoneMatch ? phoneMatch[1] : null;

      const contactData: CreateContactData = {
        name: whatsappContact.ev_push_name || 'Contato WhatsApp',
        phone: phone || undefined,
        source: 'whatsapp',
        status: 'prospect',
        whatsapp_contact_id: whatsappContact.id,
        ev_id: whatsappContact.ev_id,
        ev_remote_jid: whatsappContact.ev_remote_jid,
        ev_instance_id: whatsappContact.ev_instance_id || whatsappContact.instance_id,
        ev_is_group: whatsappContact.ev_is_group || false,
        ev_is_saved: whatsappContact.ev_is_saved || false,
        ev_type: whatsappContact.ev_type || null,
        // Metadados adicionais
        metadata: {
          whatsapp: {
            profile_pic_url: whatsappContact.ev_profile_pic_url,
            instance_name: whatsappContact.instance_name,
            created_from_whatsapp: true,
          },
          ...additionalData?.metadata,
        },
        // Dados adicionais opcionais (Enterprise Gold)
        entity_type: additionalData?.entity_type || (whatsappContact.ev_is_group ? 'PJ' : 'PF'),
        related_pj_id: additionalData?.related_pj_id,
        attributes: additionalData?.attributes,
        ...additionalData,
      };

      return createContact.mutateAsync(contactData);
    },
  };
};

export type { WhatsAppContact };

