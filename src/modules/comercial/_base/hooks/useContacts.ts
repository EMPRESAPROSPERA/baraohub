/**
 * Hook para gerenciar contatos (CRUD)
 * 
 * MIGRADO: Supabase direto → API Backend (/crm/contacts)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';
import type { Contact, ContactFilters, CreateContactData, UpdateContactData } from '../types/Contact';

export const useContacts = (filters?: ContactFilters) => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['contacts', companyScope?.companyId, filters],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const params: Record<string, unknown> = {};
      if (filters) {
        if (filters.search) params.search = filters.search;
        if (filters.status) params.status = Array.isArray(filters.status) ? filters.status.join(',') : filters.status;
        if (filters.source) params.source = Array.isArray(filters.source) ? filters.source.join(',') : filters.source;
        if (filters.assigned_to) params.assigned_to = filters.assigned_to;
        if (filters.priority) params.priority = Array.isArray(filters.priority) ? filters.priority.join(',') : filters.priority;
        if (filters.entity_type) params.entity_type = Array.isArray(filters.entity_type) ? filters.entity_type.join(',') : filters.entity_type;
        if (filters.hub_unit_id) params.hub_unit_id = filters.hub_unit_id;
        if (filters.created_from) params.created_from = filters.created_from;
        if (filters.created_to) params.created_to = filters.created_to;
      }

      const { data } = await api.get('/crm/contacts', { params });

      return (data?.data || []) as Contact[];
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
      if (!companyScope?.companyId || !contactId) {
        throw new Error('Empresa ou contato não identificado');
      }

      const { data } = await api.get(`/crm/contacts/${contactId}`);
      return data?.data as Contact;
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

      const { data } = await api.post('/crm/contacts', contactData);
      return data?.data as Contact;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contacts-stats'] });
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
      const { data } = await api.patch(`/crm/contacts/${id}`, updateData);
      return data?.data as Contact;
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

      await api.delete(`/crm/contacts/${contactId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contacts-stats'] });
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
