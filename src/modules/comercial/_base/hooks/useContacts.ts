/**
 * Hook para gerenciar contatos (CRUD)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';
import type { Contact, CreateContactData, UpdateContactData, ContactFilters } from '../types/Contact';
import { TABLES } from '@/core/utils/supabase-tables';

export const useContacts = (filters?: ContactFilters) => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['contacts', companyScope?.companyId, filters],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      let query = supabase
        .from(TABLES.ATTENDANCE_CONTACTS)
        .select('*')
        .eq('hub_company_id', companyScope.companyId)
        .eq('is_active', true);

      // Aplicar filtros
      if (filters) {
        if (filters.status) {
          if (Array.isArray(filters.status)) {
            query = query.in('status', filters.status);
          } else {
            query = query.eq('status', filters.status);
          }
        }

        if (filters.source) {
          if (Array.isArray(filters.source)) {
            query = query.in('source', filters.source);
          } else {
            query = query.eq('source', filters.source);
          }
        }

        if (filters.assigned_to) {
          query = query.eq('assigned_to', filters.assigned_to);
        }

        if (filters.priority) {
          if (Array.isArray(filters.priority)) {
            query = query.in('priority', filters.priority);
          } else {
            query = query.eq('priority', filters.priority);
          }
        }

        if (filters.entity_type) {
          if (Array.isArray(filters.entity_type)) {
            query = query.in('entity_type', filters.entity_type);
          } else {
            query = query.eq('entity_type', filters.entity_type);
          }
        }

        if (filters.hub_unit_id) {
          query = query.eq('hub_unit_id', filters.hub_unit_id);
        }

        if (filters.tags && filters.tags.length > 0) {
          query = query.contains('tags', filters.tags);
        }

        if (filters.created_from) {
          query = query.gte('created_at', filters.created_from);
        }

        if (filters.created_to) {
          query = query.lte('created_at', filters.created_to);
        }

        // Busca textual
        if (filters.search) {
          const searchTerm = filters.search.toLowerCase();
          query = query.or(`name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,document.ilike.%${searchTerm}%`);
        }
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('[useContacts] Erro ao buscar contatos:', error);
        throw error;
      }

      return (data || []) as Contact[];
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 30000, // 30 segundos
  });
};

export const useContact = (contactId: string) => {
  const { data: companyScope } = useCompanyScope();

  return useQuery({
    queryKey: ['contact', contactId, companyScope?.companyId],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const { data, error } = await supabase
        .from(TABLES.ATTENDANCE_CONTACTS)
        .select('*')
        .eq('id', contactId)
        .eq('hub_company_id', companyScope.companyId)
        .single();

      if (error) {
        console.error('[useContact] Erro ao buscar contato:', error);
        throw error;
      }

      return data as Contact;
    },
    enabled: !!contactId && !!companyScope?.companyId,
  });
};

export const useCreateContact = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async (contactData: CreateContactData) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada. Selecione uma empresa primeiro.');
      }

      if (!contactData.name || contactData.name.trim() === '') {
        throw new Error('Nome é obrigatório');
      }

      const { data, error } = await supabase
        .from(TABLES.ATTENDANCE_CONTACTS)
        .insert([{
          name: contactData.name.trim(),
          email: contactData.email?.trim() || null,
          phone: contactData.phone?.trim() || null,
          document: contactData.document?.trim() || null,
          entity_type: contactData.entity_type || 'CONTACT',
          status: contactData.status || 'prospect',
          source: contactData.source || 'manual',
          campaign_id: contactData.campaign_id || null,
          landing_page_id: contactData.landing_page_id || null,
          interest: contactData.interest?.trim() || null,
          budget_range: contactData.budget_range?.trim() || null,
          estimated_value: contactData.estimated_value || null,
          assigned_to: contactData.assigned_to || null,
          owner_id: contactData.owner_id || null,
          priority: contactData.priority || 'medium',
          notes: contactData.notes?.trim() || null,
          tags: contactData.tags || null,
          metadata: contactData.metadata || null,
          // Endereço
          address: contactData.address?.trim() || null,
          street_type: contactData.street_type?.trim() || null,
          street_name: contactData.street_name?.trim() || null,
          number: contactData.number?.trim() || null,
          block: contactData.block?.trim() || null,
          lot: contactData.lot?.trim() || null,
          neighborhood: contactData.neighborhood?.trim() || null,
          condominium: contactData.condominium?.trim() || null,
          km: contactData.km?.trim() || null,
          city: contactData.city?.trim() || null,
          state: contactData.state?.trim() || null,
          zip_code: contactData.zip_code?.trim() || null,
          // UTM
          utm_source: contactData.utm_source?.trim() || null,
          utm_medium: contactData.utm_medium?.trim() || null,
          utm_campaign: contactData.utm_campaign?.trim() || null,
          utm_content: contactData.utm_content?.trim() || null,
          utm_term: contactData.utm_term?.trim() || null,
          // Campos WhatsApp
          whatsapp_contact_id: contactData.whatsapp_contact_id || null,
          ev_id: contactData.ev_id?.trim() || null,
          ev_remote_jid: contactData.ev_remote_jid?.trim() || null,
          ev_instance_id: contactData.ev_instance_id || null,
          ev_is_group: contactData.ev_is_group || false,
          ev_is_saved: contactData.ev_is_saved || false,
          ev_type: contactData.ev_type?.trim() || null,
          // Multi-tenant
          hub_company_id: companyScope.companyId,
          company_id: companyScope.companyId,
        }])
        .select()
        .single();

      if (error) {
        console.error('[useCreateContact] Erro ao criar contato:', error);
        throw error;
      }

      return data as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      toast({
        title: "Contato criado!",
        description: "Contato cadastrado com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao criar contato",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateContact = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async (contactData: UpdateContactData) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const { id, ...updateData } = contactData;

      // Remover campos undefined
      const cleanData: any = {};
      Object.keys(updateData).forEach(key => {
        const value = (updateData as any)[key];
        if (value !== undefined) {
          if (typeof value === 'string') {
            cleanData[key] = value.trim() || null;
          } else {
            cleanData[key] = value;
          }
        }
      });

      const { data, error } = await supabase
        .from(TABLES.ATTENDANCE_CONTACTS)
        .update(cleanData)
        .eq('id', id)
        .eq('hub_company_id', companyScope.companyId)
        .select()
        .single();

      if (error) {
        console.error('[useUpdateContact] Erro ao atualizar contato:', error);
        throw error;
      }

      return data as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contact'] });
      toast({
        title: "Contato atualizado!",
        description: "Contato atualizado com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao atualizar contato",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

export const useDeleteContact = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();

  return useMutation({
    mutationFn: async (contactId: string) => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      // Soft delete (marcar como inativo)
      const { error } = await supabase
        .from(TABLES.ATTENDANCE_CONTACTS)
        .update({ is_active: false })
        .eq('id', contactId)
        .eq('hub_company_id', companyScope.companyId);

      if (error) {
        console.error('[useDeleteContact] Erro ao deletar contato:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      toast({
        title: "Contato removido!",
        description: "Contato removido com sucesso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao remover contato",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

