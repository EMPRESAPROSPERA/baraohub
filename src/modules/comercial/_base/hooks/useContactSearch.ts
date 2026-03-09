/**
 * Hook para busca e filtros avançados de contatos
 *
 * MIGRADO: Supabase direto → API Backend (/crm/contacts)
 * Padrão API-First — ver: docs/architecture/API-FIRST-PATTERN.md
 */

import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import type { Contact, ContactFilters, ContactStats } from '../types/Contact';

export const useContactSearch = (filters: ContactFilters) => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['contacts-search', companyScope?.companyId, filters],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      // Build query params from filters
      const params: Record<string, unknown> = {};

      if (filters.status) {
        params.status = Array.isArray(filters.status)
          ? filters.status.join(',')
          : filters.status;
      }
      if (filters.source) {
        params.source = Array.isArray(filters.source)
          ? filters.source.join(',')
          : filters.source;
      }
      if (filters.entity_type) {
        params.entity_type = Array.isArray(filters.entity_type)
          ? filters.entity_type.join(',')
          : filters.entity_type;
      }
      if (filters.priority) {
        params.priority = Array.isArray(filters.priority)
          ? filters.priority.join(',')
          : filters.priority;
      }
      if (filters.assigned_to) params.assigned_to = filters.assigned_to;
      if (filters.hub_unit_id) params.hub_unit_id = filters.hub_unit_id;
      if (filters.created_from) params.created_from = filters.created_from;
      if (filters.created_to) params.created_to = filters.created_to;
      if (filters.search) params.search = filters.search;

      const { data } = await api.get('/crm/contacts', { params });

      return (data?.data || []) as Contact[];
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 30000,
  });
};

export const useContactStats = () => {
  const { data: companyScope, isCompanyScopeReady } = useCompanyScope();

  return useQuery({
    queryKey: ['contacts-stats', companyScope?.companyId],
    queryFn: async () => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada');
      }

      const { data } = await api.get('/crm/contacts/stats');
      return data?.data as ContactStats;
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 60000, // 1 minuto
  });
};
