/**
 * Hook para busca e filtros avançados de contatos
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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

      let query = supabase
        .from('vw_mod_comercial_contacts')
        .select('*')
        .eq('hub_company_id', companyScope.companyId)
        .eq('is_active', true);

      // Aplicar todos os filtros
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

      // Busca textual (name, email, phone, document)
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        query = query.or(
          `name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,document.ilike.%${searchTerm}%`
        );
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) {
        console.error('[useContactSearch] Erro ao buscar contatos:', error);
        throw error;
      }

      return (data || []) as Contact[];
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

      const { data, error } = await supabase
        .from('vw_mod_comercial_contacts')
        .select('status')
        .eq('hub_company_id', companyScope.companyId)
        .eq('is_active', true);

      if (error) {
        console.error('[useContactStats] Erro ao buscar estatísticas:', error);
        throw error;
      }

      const stats: ContactStats = {
        total: data?.length || 0,
        prospect: 0,
        lead: 0,
        qualified: 0,
        opportunity: 0,
        proposal: 0,
        negotiation: 0,
        customer: 0,
        lost: 0,
        inactive: 0,
      };

      data?.forEach(contact => {
        const status = contact.status as keyof ContactStats;
        if (status in stats) {
          stats[status]++;
        }
      });

      return stats;
    },
    enabled: isCompanyScopeReady && !!companyScope?.companyId,
    staleTime: 60000, // 1 minuto
  });
};

