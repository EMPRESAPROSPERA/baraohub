import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface HubBusinessUnit {
  id: string;
  name: string;
  code: string;
  status: string;
  metadata: Record<string, unknown>;
}

export interface HubCompany {
  id: string;
  legal_name: string;
  trade_name: string | null;
  code: string;
  company_type: string;
  status: string;
  metadata: Record<string, unknown>;
  hub_business_units?: HubBusinessUnit[];
}

export interface HubOrgGroup {
  id: string;
  name: string;
  code: string;
  legal_name: string | null;
  timezone: string;
  status: string;
  metadata: Record<string, unknown>;
  hub_companies?: HubCompany[];
}

export function useHubOrganization() {
  return useQuery({
    queryKey: ['hub-org-structure'],
    queryFn: async () => {
      console.log('🔍 [useHubOrganization] Carregando estrutura organizacional...');
      
      const { data, error } = await supabase
        .from('core_hub_org_groups')
        .select(`
          id,
          name,
          code,
          legal_name,
          timezone,
          status,
          metadata,
          hub_companies:core_hub_companies (
            id,
            legal_name,
            trade_name,
            code,
            company_type,
            status,
            metadata,
            hub_business_units:core_hub_business_units (
              id,
              name,
              code,
              status,
              metadata
            )
          )
        `)
        .order('name', { ascending: true });

      if (error) {
        console.error('❌ [useHubOrganization] Erro ao carregar:', error);
        throw error;
      }
      
      console.log('✅ [useHubOrganization] Dados carregados:', data?.length || 0, 'grupos');
      console.log('📊 [useHubOrganization] Dados completos:', data);
      
      return (data || []) as HubOrgGroup[];
    },
    retry: 1,
    staleTime: 30000,
  });
}

export interface HubScopeSet {
  id: string;
  org_group_id: string;
  name: string;
  code: string | null;
  scope_kind: string;
  is_default: boolean;
  allow_hybrid: boolean;
  metadata: Record<string, unknown>;
}

export function useHubScopeSets(orgGroupId?: string) {
  return useQuery({
    queryKey: ['hub-scope-sets', orgGroupId],
    queryFn: async () => {
      const query = supabase
        .from('core_hub_scope_sets')
        .select('id, org_group_id, name, code, scope_kind, is_default, allow_hybrid, metadata')
        .order('is_default', { ascending: false })
        .order('name', { ascending: true });

      if (orgGroupId) {
        query.eq('org_group_id', orgGroupId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as HubScopeSet[];
    },
    enabled: !!orgGroupId,
  });
}

