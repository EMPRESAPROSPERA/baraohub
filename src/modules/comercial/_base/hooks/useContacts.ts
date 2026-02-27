/**
 * Hook para gerenciar contatos (CRUD)
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';
import type { Contact, ContactFilters, CreateContactData, UpdateContactData } from '../types/Contact';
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
        .from(TABLES.CRM_CUSTOMERS)
        .select('*')
        .eq('hub_company_id', companyScope.companyId);

      // Aplicar filtros (apenas campos que existem na view vw_mod_crm_customers)
      if (filters) {
        if (filters.created_from) {
          query = query.gte('created_at', filters.created_from);
        }

        if (filters.created_to) {
          query = query.lte('created_at', filters.created_to);
        }

        // Busca textual - apenas campos que existem na view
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
        .from(TABLES.CRM_CUSTOMERS)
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
        .from(TABLES.CRM_CUSTOMERS)
        .insert([{
          name: contactData.name.trim(),
          document: contactData.document || null,
          phone: contactData.phone || null,
          email: contactData.email || null,
          customer_type: contactData.entity_type || 'PF',
          street_type: contactData.street_type || null,
          street_name: contactData.street_name || null,
          number: contactData.number || null,
          neighborhood: contactData.neighborhood || null,
          city: contactData.city || null,
          state: contactData.state || null,
          zip_code: contactData.zip_code || null,
          hub_company_id: companyScope.companyId,
          company_id: companyScope.companyId,
        }])
        .select()
        .single();

      if (error) {
        console.error('[useCreateContact] Erro ao criar contato:', error);
        throw error;
      }

      // Se houver atributos dinâmicos, salvá-los
      if (contactData.attributes && contactData.attributes.length > 0) {
        const attributesToInsert = contactData.attributes.map(attr => ({
          contact_id: data.id,
          attr_type: attr.attr_type,
          attr_label: attr.attr_label,
          attr_value: attr.attr_value,
          is_primary: attr.is_primary || false,
        }));

        const { error: attrError } = await supabase
          .from('mod_crm.contact_attributes')
          .insert(attributesToInsert);

        if (attrError) {
          console.error('[useCreateContact] Erro ao criar atributos:', attrError);
        }
      }

      const createdContact = data as unknown as Contact;

      // Se houver atributos dinâmicos, salvá-los
      if (contactData.attributes && (contactData.attributes as unknown[]).length > 0) {
        const attributesToInsert = (contactData.attributes as unknown[]).map(attr => ({
          contact_id: createdContact.id,
          attr_type: attr.attr_type,
          attr_label: attr.attr_label,
          attr_value: attr.attr_value,
          is_primary: attr.is_primary || false,
        }));

        const { error: attrError } = await supabase
          .from(TABLES.CRM_CONTACT_ATTRIBUTES)
          .insert(attributesToInsert);

        if (attrError) {
          console.error('[useCreateContact] Erro ao criar atributos:', attrError);
        }
      }

      return createdContact;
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
      const cleanData: unknown = {};
      Object.keys(updateData).forEach(key => {
        const value = (updateData as unknown)[key];
        if (value !== undefined) {
          if (typeof value === 'string') {
            cleanData[key] = value.trim() || null;
          } else {
            cleanData[key] = value;
          }
        }
      });

      const { data, error } = await supabase
        .from(TABLES.CRM_CUSTOMERS)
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
        .from(TABLES.CRM_CUSTOMERS)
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

