/**
 * useCompanyScopeCache - Query Management & Cache
 *
 * Responsabilidade única:
 * - Gerenciar queries do React Query
 * - Buscar dados de usuário real e contexto
 * - Computar valores derivados (isRealAdmin, roles, etc.)
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { TABLES } from '@/core/utils/supabase-tables';
import { AccessLevel, ROLE_TO_LEVEL } from '@/core/modules/users/types/accessLevels';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

export interface CompanyOption {
  id: string;
  name: string;
  code?: string | null;
}

interface CompanyRow {
  id: string;
  trade_name?: string | null;
  legal_name?: string | null;
  code?: string | null;
  is_default?: boolean | null;
}

export interface RealUserProfile {
  id: string;
  role?: string;
}

export interface ContextProfile {
  userId: string;
  role?: string;
  status?: string;
  companies: CompanyOption[];
  defaultCompanyId: string | null;
  defaultCompanyCode?: string | null;
  isImpersonating: boolean;
}

interface UseCompanyScopeCacheProps {
  impersonatedUserId: string | null | undefined;
}

interface UseCompanyScopeCacheReturn {
  realUserQuery: {
    data?: RealUserProfile;
    isLoading: boolean;
    error: unknown;
  };
  contextQuery: {
    data?: ContextProfile;
    isLoading: boolean;
    error: unknown;
  };
  isRealAdmin: boolean;
  isRealSuperAdmin: boolean;
}

/**
 * Hook para gerenciar queries e cache de dados de empresa/usuário
 */
export const useCompanyScopeCache = ({
  impersonatedUserId
}: UseCompanyScopeCacheProps): UseCompanyScopeCacheReturn => {
  const { user, profile: authProfile, loading: authLoading } = useAuth();

  // 1. QUERY REAL USER (Security Source of Truth)
  // Agora usa os dados já validados e cacheados pelo AuthContext
  const realUserQuery = useQuery({
    queryKey: ['real-user-profile', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('No authenticated user');
      
      // Se o AuthContext ainda está carregando o profile real, esperamos um pouco
      // ou usamos o que ele já tem se disponível
      return {
        id: user.id,
        role: authProfile?.role
      };
    },
    enabled: !authLoading && !!user,
    staleTime: 5 * 60 * 1000,
  });

  // Computed: isRealAdmin (if real user is admin)
  const isRealAdmin = useMemo(() => {
    if (!realUserQuery.data?.role) return false;
    const level = ROLE_TO_LEVEL[realUserQuery.data.role.toLowerCase()] ?? 99;
    return level <= AccessLevel.LEVEL_1;
  }, [realUserQuery.data]);

  // Computed: isRealSuperAdmin (if real user is super admin)
  const isRealSuperAdmin = useMemo(() => {
    if (!realUserQuery.data?.role) return false;
    const role = realUserQuery.data.role.toLowerCase();
    return role === 'super_admin' || role === 'superadmin';
  }, [realUserQuery.data]);

  // 2. QUERY CONTEXT DATA (Real OR Impersonated)
  const contextQuery = useQuery({
    queryKey: ['context-profile', impersonatedUserId, realUserQuery.data?.id],
    queryFn: async () => {
      // Se tem userId simulado E somos admin, buscar dados do alvo
      if (impersonatedUserId && isRealSuperAdmin) {
        console.log('[useCompanyScopeCache] 🎭 Loading Impersonated Profile:', impersonatedUserId);

        const { data: targetProfile, error } = await supabase
          .from(TABLES.PROFILES)
          .select('user_id, role, status')
          .eq('user_id', impersonatedUserId)
          .single();

        if (error) throw error;

        // Buscar empresas do alvo
        const { data: userCompanies, error: rolesError } = await supabase
          .from(TABLES.CORE_USER_COMPANIES)
          .select('company_id')
          .eq('user_id', impersonatedUserId);

        if (rolesError) throw rolesError;

        let targetCompanies: CompanyRow[] = [];
        const companyIds = userCompanies?.map(r => r.company_id) || [];

        if (companyIds.length > 0) {
          const { data: companies, error: compError } = await supabase
            .from(TABLES.CORE_COMPANIES)
            .select('id, trade_name, legal_name, code')
            .in('id', companyIds);

          if (compError) throw compError;
          targetCompanies = (companies || []) as unknown as CompanyRow[];
        }

        return {
          userId: targetProfile.user_id,
          role: targetProfile.role,
          status: targetProfile.status,
          companies: targetCompanies.map((c) => ({
            id: c.id,
            name: c.trade_name || c.legal_name || 'Sem nome',
            code: c.code
          })),
          defaultCompanyId: targetCompanies?.[0]?.id || null,
          defaultCompanyCode: targetCompanies?.[0]?.code || null,
          isImpersonating: true
        };
      }

      // Senão, comportamento normal (Real User)
      const userId = realUserQuery.data?.id;
      if (!userId) throw new Error('No user');

      const { data: profile } = await supabase
        .from(TABLES.PROFILES)
        .select('user_id, role, status')
        .eq('user_id', userId)
        .maybeSingle();

      // Buscar empresas normais via RPC (padrão original - sem problemas de RLS)
      const { data: myCompanies, error: rpcError } = await supabase.rpc('get_user_accessible_companies');

      if (rpcError) {
        console.warn('[useCompanyScopeCache] ⚠️ RPC get_user_accessible_companies falhou — seguindo com lista vazia:', rpcError);
      }

      const rpcCompanies = (myCompanies || []) as unknown as CompanyRow[];

      // Tentar buscar empresa padrão via RPC is_default field
      let defaultCompany = rpcCompanies.find((c) => c.is_default);

      // Se não encontrou via is_default, usar a primeira empresa como fallback
      if (!defaultCompany && rpcCompanies.length > 0) {
        console.log('[useCompanyScopeCache] ⚠️ is_default not found, using first company as default');
        defaultCompany = rpcCompanies[0];
      }

      const defaultId = defaultCompany?.id || null;
      const defaultCode = defaultCompany?.code || null;

      console.log('[useCompanyScopeCache] 🏢 Default Company:', { defaultId, defaultCode, found: !!defaultCompany });

      return {
        userId: userId,
        role: profile?.role,
        status: profile?.status,
        companies: rpcCompanies.map((c) => ({
          id: c.id,
          name: c.trade_name || 'Sem nome',
          code: c.code
        })),
        defaultCompanyId: defaultId,
        defaultCompanyCode: defaultCode,
        isImpersonating: false
      };
    },
    enabled: !!realUserQuery.data?.id,
    staleTime: 2 * 60 * 1000,
  });

  return {
    realUserQuery,
    contextQuery,
    isRealAdmin,
    isRealSuperAdmin
  };
};
