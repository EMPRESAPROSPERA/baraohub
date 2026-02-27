/**
 * useScopes Hook
 * 
 * Gerencia scope sets para multi-tenancy flexível.
 * Permite criar recursos globais, por empresa, por grupo ou mistos.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useToast } from "@/core/ui/hooks/useToast";

export interface ScopeSetMember {
  id: string;
  org_group_id?: string;
  company_id?: string;
  business_unit_id?: string;
  company?: {
    id: string;
    legal_name: string;
    trade_name: string | null;
  };
  org_group?: {
    id: string;
    name: string;
    code: string;
  };
  business_unit?: {
    id: string;
    name: string;
    code: string;
  };
}

export interface ScopeSet {
  id: string;
  org_group_id: string;
  name: string;
  code: string | null;
  description: string | null;
  scope_kind: 'group' | 'company' | 'unit' | 'mixed';
  is_default: boolean;
  allow_hybrid: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  members?: ScopeSetMember[];
}

/**
 * Hook para gerenciar Scope Sets
 */
export function useScopes() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Buscar todos scope sets
  const { data: scopeSets, isLoading, error } = useQuery<ScopeSet[]>({
    queryKey: ['scope-sets'],
    queryFn: async () => {
      console.log('[useScopes] 🔍 Buscando scope sets...');
      
      const { data, error } = await supabase
        .from('core_hub_scope_sets')
        .select(`
          *,
          members:core_hub_scope_set_members(
            id,
            org_group_id,
            company_id,
            business_unit_id,
            company:core_hub_companies(id, legal_name, trade_name),
            org_group:core_hub_org_groups(id, name, code),
            business_unit:core_hub_business_units(id, name, code)
          )
        `)
        .order('name');

      if (error) {
        console.error('[useScopes] ❌ Erro ao buscar scope sets:', error);
        throw error;
      }

      console.log('[useScopes] ✅ Scope sets encontrados:', data?.length || 0);
      return data as ScopeSet[];
    }
  });

  // Buscar scope set específico
  const getScopeSet = async (scopeSetId: string): Promise<ScopeSet | null> => {
    const { data, error } = await supabase
      .from('core_hub_scope_sets')
      .select(`
        *,
        members:core_hub_scope_set_members(
          id,
          org_group_id,
          company_id,
          business_unit_id,
          company:core_hub_companies(id, legal_name, trade_name),
          org_group:core_hub_org_groups(id, name, code),
          business_unit:core_hub_business_units(id, name, code)
        )
      `)
      .eq('id', scopeSetId)
      .single();

    if (error) {
      console.error('[useScopes] ❌ Erro ao buscar scope set:', error);
      return null;
    }

    return data as ScopeSet;
  };

  // Criar novo scope set
  const createScopeSetMutation = useMutation({
    mutationFn: async (newScopeSet: {
      name: string;
      code?: string;
      description?: string;
      scope_kind: 'group' | 'company' | 'unit' | 'mixed';
      org_group_id: string;
      members: Array<{
        company_id?: string;
        org_group_id?: string;
        business_unit_id?: string;
      }>;
    }) => {
      // 1. Criar scope set
      const { data: scopeSet, error: scopeError } = await supabase
        .from('core_hub_scope_sets')
        .insert({
          name: newScopeSet.name,
          code: newScopeSet.code,
          description: newScopeSet.description,
          scope_kind: newScopeSet.scope_kind,
          org_group_id: newScopeSet.org_group_id
        })
        .select()
        .single();

      if (scopeError) throw scopeError;

      // 2. Adicionar membros
      if (newScopeSet.members.length > 0) {
        const { error: membersError } = await supabase
          .from('core_hub_scope_set_members')
          .insert(
            newScopeSet.members.map(member => ({
              scope_set_id: scopeSet.id,
              ...member
            }))
          );

        if (membersError) throw membersError;
      }

      return scopeSet;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['scope-sets'] });
      toast({
        title: '✅ Scope criado!',
        description: 'Novo conjunto de escopo criado com sucesso.'
      });
    },
    onError: (error: unknown) => {
      console.error('[useScopes] ❌ Erro ao criar scope:', error);
      toast({
        title: '❌ Erro ao criar scope',
        description: error.message,
        variant: 'destructive'
      });
    }
  });

  // Helper: Formatar nome do scope para exibição
  const formatScopeName = (scope: ScopeSet): string => {
    if (!scope.members || scope.members.length === 0) {
      return `${scope.name} (vazio)`;
    }

    const companyNames = scope.members
      .filter(m => m.company)
      .map(m => m.company!.trade_name || m.company!.legal_name)
      .join(', ');

    return `${scope.name} (${companyNames || 'configuração pendente'})`;
  };

  // Helper: Verificar se usuário tem acesso ao scope
  const userHasAccessToScope = (scopeSetId: string | null, isGlobal: boolean): boolean => {
    // Global: todos têm acesso
    if (isGlobal || !scopeSetId) {
      return true;
    }

    // TODO: Implementar check real com company_id do usuário
    // Por enquanto, retorna true (será validado no backend via RLS)
    return true;
  };

  return {
    scopeSets: scopeSets || [],
    isLoading,
    error,
    getScopeSet,
    createScopeSet: createScopeSetMutation.mutate,
    formatScopeName,
    userHasAccessToScope
  };
}

/**
 * Hook simplificado para apenas listar scopes no selector
 */
export function useScopeOptions() {
  const { scopeSets, isLoading } = useScopes();

  const options = [
    { value: 'global', label: '🌐 Global (Todas as Empresas)', isGlobal: true },
    ...scopeSets.map(scope => ({
      value: scope.id,
      label: scope.name,
      isGlobal: false,
      description: scope.description
    }))
  ];

  return { options, isLoading };
}














