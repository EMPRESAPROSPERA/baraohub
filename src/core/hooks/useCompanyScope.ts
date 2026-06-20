/**
 * useCompanyScope - Company Scope Management (Composição)
 *
 * UPDATED: 2025-10-27 - Sistema NOVO (core_companies)
 * ✅ USA: core_companies (sistema novo multi-tenant)
 * ✅ USA: core_profiles.role (enum direto)
 *
 * Responsabilidade principal:
 * - Compor os 3 hooks focados (Cache, Sync, Impersonation)
 * - Computar valores derivados (effectiveRole, effectiveCompanyId, etc.)
 * - Retornar interface pública estável
 *
 * Arquitetura:
 * - useCompanyScopeCache: Query management & data fetching
 * - useCompanyScopeSync: Real-time sync (localStorage, DOM, events)
 * - useImpersonation: Impersonation control
 * - useCompanyScope: Composição final
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ensureCompanySync, notifyCompanyChange } from '@/core/utils/companySync';
import { supabase } from '@/core/lib/supabase';
import { AccessLevel, ROLE_TO_LEVEL } from '@/core/modules/users/types/accessLevels';
import { useCompanyScopeCache } from './useCompanyScopeCache';
import { useCompanyScopeSync } from './useCompanyScopeSync';
import { useImpersonation } from './useImpersonation';

interface CompanyOption {
  id: string;
  name: string;
  code?: string | null;
}

interface CompanyScopeData {
  userId: string;
  companyId: string | null | undefined;
  companyCode?: string | null;
  role?: string;
  status?: string;
  isImpersonating?: boolean;
}

/**
 * Hook principal para gerenciar escopo de empresa do usuário
 * Compõe Cache + Sync + Impersonation
 */
export const useCompanyScope = () => {
  // Estado local sincronizado com localStorage
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('currentCompanyId') : null
  );

  // 1. Cache Hook (queries and data management) - calculates isRealSuperAdmin internally
  // NOTE: Initially passes undefined for impersonatedUserId, will be set after Impersonation hook
  const { realUserQuery, contextQuery, isRealAdmin, isRealSuperAdmin } = useCompanyScopeCache({
    impersonatedUserId: undefined
  });

  // 2. Impersonation Hook (manages impersonation state) - needs isRealSuperAdmin from cache
  const { impersonatedRole, impersonatedUserId, setImpersonation } = useImpersonation({
    isRealSuperAdmin
  });

  // Sincronizar empresa ao montar
  useEffect(() => {
    let cancelled = false;

    const initSync = async () => {
      // Se estiver impersonando, NÃO sincronizar (respeitar simulação)
      if (localStorage.getItem('impersonatedUserId') || localStorage.getItem('impersonatedRole')) {
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        console.log('[CompanyScope] Sessão ausente; sincronização de empresa adiada');
        return;
      }

      await ensureCompanySync();

      if (cancelled) return;

      const syncedId = localStorage.getItem('currentCompanyId');
      if (syncedId !== overrideCompanyId) {
        setOverrideCompanyId(syncedId);
      }
    };

    initSync();

    return () => {
      cancelled = true;
    };
  }, [overrideCompanyId]);

  // Compute effective role
  const effectiveRole = useMemo(() => {
    // Se override de role manual (Modo Cargo)
    if (impersonatedRole && isRealSuperAdmin && !impersonatedUserId) {
      return impersonatedRole;
    }
    // Se modo usuário, vem do contextQuery
    return contextQuery.data?.role;
  }, [impersonatedRole, impersonatedUserId, contextQuery.data?.role, isRealSuperAdmin]);

  const companiesList = useMemo(() => {
    return contextQuery.data?.companies || [];
  }, [contextQuery.data]);

  const effectiveCompanyId = useMemo(() => {
    // Se dados ainda carregando...
    if (contextQuery.isLoading) return overrideCompanyId;

    // Se override manual existe...
    if (overrideCompanyId) {
      const exists = companiesList.some(c => c.id === overrideCompanyId);
      if (exists) return overrideCompanyId;

      if (impersonatedUserId || impersonatedRole) {
        if (companiesList.length > 0) return companiesList[0].id;
      }
    }

    return overrideCompanyId || contextQuery.data?.defaultCompanyId || companiesList[0]?.id || null;
  }, [overrideCompanyId, contextQuery.data, companiesList, impersonatedUserId, impersonatedRole, contextQuery.isLoading]);

  // 3. Sync Hook (real-time sync)
  const { overrideCompanyCode, setOverrideCompanyCode } = useCompanyScopeSync({
    effectiveCompanyId,
    effectiveCompanyCode: companiesList.find(c => c.id === effectiveCompanyId)?.code || contextQuery.data?.defaultCompanyCode || null,
    companiesList,
    onExternalCompanyChange: (companyId: string) => {
      setOverrideCompanyId(companyId);
    }
  });

  const isAdminEffective = useMemo(() => {
    if (!effectiveRole) return false;
    return (ROLE_TO_LEVEL[effectiveRole.toLowerCase()] ?? 99) <= AccessLevel.LEVEL_1;
  }, [effectiveRole]);

  const setCompanyId = useCallback(
    (id: string | null) => {
      setOverrideCompanyId(id);
      if (id) {
        const c = companiesList.find(x => x.id === id);
        if (c?.code) {
          setOverrideCompanyCode(c.code);
          localStorage.setItem('currentCompanyId', id);
          localStorage.setItem('currentCompanyCode', c.code);
          document.documentElement.setAttribute('data-company', c.code);
          notifyCompanyChange(id, c.code);
        }
      } else {
        localStorage.removeItem('currentCompanyId');
        localStorage.removeItem('currentCompanyCode');
      }
    },
    [companiesList, setOverrideCompanyCode]
  );

  const effectiveCompanyCode = useMemo(() => {
    return companiesList.find(c => c.id === effectiveCompanyId)?.code || contextQuery.data?.defaultCompanyCode || null;
  }, [effectiveCompanyId, companiesList, contextQuery.data]);

  // Estabilizar referência de `data` para evitar re-renders/effects em cascata
  const userIdValue = contextQuery.data?.userId || realUserQuery.data?.id || '';
  const statusValue = contextQuery.data?.status;
  const isImpersonatingValue = !!(impersonatedRole || impersonatedUserId);

  const data = useMemo(() => ({
    userId: userIdValue,
    companyId: effectiveCompanyId,
    companyCode: effectiveCompanyCode,
    role: effectiveRole,
    status: statusValue,
    isImpersonating: isImpersonatingValue,
  }), [userIdValue, effectiveCompanyId, effectiveCompanyCode, effectiveRole, statusValue, isImpersonatingValue]);

  // Return stable public API (no breaking changes)
  return {
    data,
    isLoading: contextQuery.isLoading || realUserQuery.isLoading,
    isCompanyScopeReady: !contextQuery.isLoading && !!effectiveRole,
    isAdmin: isAdminEffective,
    isRealAdmin,
    isRealSuperAdmin,
    companies: companiesList,
    setCompanyId,
    setImpersonation
  };
};