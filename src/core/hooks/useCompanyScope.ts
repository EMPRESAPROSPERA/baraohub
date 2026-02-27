/**
 * UPDATED: 2025-10-27 - Sistema NOVO (core_companies)
 * 
 * ✅ USA: core_companies (sistema novo multi-tenant)
 * ✅ USA: core_profiles.role (enum direto)
 * ⚠️ ANTIGO: companies (tabela legado - DEPRECATED)
 * 
 * Ver documentação completa: DATABASE_SYSTEMS.md
 */
/**
 * UPDATED: 2025-10-27 - Sistema NOVO (core_companies)
 * 
 * ✅ USA: core_companies (sistema novo multi-tenant)
 * ✅ USA: core_profiles.role (enum direto)
 * ⚠️ ANTIGO: companies (tabela legado - DEPRECATED)
 * 
 * Ver documentação completa: DATABASE_SYSTEMS.md
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/core/lib/supabase";
import { TABLES } from "@/core/utils/supabase-tables";
import { ensureCompanySync, notifyCompanyChange, syncUserCompany } from "@/core/utils/companySync";
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels";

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

export const useCompanyScope = () => {
  const queryClient = useQueryClient();

  // Estado local sincronizado com localStorage para persistência imediata
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyId") : null
  );

  const [overrideCompanyCode, setOverrideCompanyCode] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyCode") : null
  );

  // 🎭 IMPERSONATION STATES
  const [impersonatedRole, setImpersonatedRole] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("impersonatedRole") : null
  );
  
  const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("impersonatedUserId") : null
  );

  // Aplicar tema IMEDIATAMENTE ao montar
  useEffect(() => {
    if (typeof window !== "undefined" && overrideCompanyCode) {
      document.documentElement.setAttribute('data-company', overrideCompanyCode);
    }
  }, []);

  // Sincronizar empresa ao montar
  useEffect(() => {
    const initSync = async () => {
      // Se estiver impersonando, NÃO sincronizar (respeitar simulação)
      if (localStorage.getItem("impersonatedUserId") || localStorage.getItem("impersonatedRole")) {
        return;
      }

      await ensureCompanySync();
      
      const syncedId = localStorage.getItem("currentCompanyId");
      const syncedCode = localStorage.getItem("currentCompanyCode");
      
      if (syncedId !== overrideCompanyId) {
        setOverrideCompanyId(syncedId);
      }
      if (syncedCode !== overrideCompanyCode) {
        setOverrideCompanyCode(syncedCode);
      }
    };
    
    initSync();

    // Listen for cross-component updates
    const handleCompanyChange = (e: CustomEvent<{ companyId: string }>) => {
      console.log('[useCompanyScope] 🔄 Received external company switch:', e.detail.companyId);
      setOverrideCompanyId(e.detail.companyId);
      const code = localStorage.getItem("currentCompanyCode");
      if (code) setOverrideCompanyCode(code);
    };

    window.addEventListener('companyChanged', handleCompanyChange as EventListener);
    
    return () => {
      window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
    };
  }, []);

  // 1. QUERY REAL USER (Security Source of Truth)
  const realUserQuery = useQuery({
    queryKey: ["real-user-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("No authenticated user");

      const { data: profile } = await supabase
        .from(TABLES.PROFILES) // ✅ Updated to use View
        .select("role")
        .eq("user_id", user.user.id)
        .maybeSingle();

      return {
        id: user.user.id,
        role: profile?.role
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  const isRealAdmin = useMemo(() => {
    if (!realUserQuery.data?.role) return false;
    const level = ROLE_TO_LEVEL[realUserQuery.data.role.toLowerCase()] ?? 99;
    return level <= AccessLevel.LEVEL_1;
  }, [realUserQuery.data]);

  const isRealSuperAdmin = useMemo(() => {
    if (!realUserQuery.data?.role) return false;
    const level = ROLE_TO_LEVEL[realUserQuery.data.role.toLowerCase()] ?? 99;
    return level === AccessLevel.LEVEL_0;
  }, [realUserQuery.data]);

  // 2. QUERY CONTEXT DATA (Real OR Impersonated)
  const contextQuery = useQuery({
    queryKey: ["context-profile", impersonatedUserId, realUserQuery.data?.id],
    queryFn: async () => {
      // Se tem userId simulado E somos admin, buscar dados do alvo
      if (impersonatedUserId && isRealSuperAdmin) {
        console.log('[useCompanyScope] 🎭 Loading Impersonated Profile:', impersonatedUserId);
        
        // Buscar perfil do alvo
        const { data: targetProfile, error } = await supabase
          .from(TABLES.PROFILES)
          .select("user_id, role, status")
          .eq("user_id", impersonatedUserId)
          .single();
          
        if (error) throw error;
        
        // Buscar empresas do alvo (usando query direta ao invés de RPC)
        const { data: userCompanies, error: rolesError } = await supabase
          .from(TABLES.CORE_USER_COMPANIES)
          .select('company_id')
          .eq('user_id', impersonatedUserId);

        if (rolesError) throw rolesError;

        let targetCompanies: unknown[] = [];
        const companyIds = userCompanies?.map(r => r.company_id) || [];

        if (companyIds.length > 0) {
           const { data: companies, error: compError } = await supabase
             .from(TABLES.CORE_COMPANIES)
             .select('id, trade_name, fantasy_name, code')
             .in('id', companyIds);
             
           if (compError) throw compError;
           targetCompanies = companies || [];
        }

        return {
          userId: targetProfile.user_id,
          role: targetProfile.role,
          status: targetProfile.status,
          companies: targetCompanies.map((c: unknown) => ({
            id: c.id,
            name: c.trade_name || c.fantasy_name || 'Sem nome', // Fallback robusto
            code: c.code
          })),
          defaultCompanyId: targetCompanies?.[0]?.id || null, // Fallback safe
          defaultCompanyCode: targetCompanies?.[0]?.code || null,
          isImpersonating: true
        };
      }

      // Senão, comportamento normal (Real User)
      const userId = realUserQuery.data?.id;
      if (!userId) throw new Error("No user");

      const { data: profile } = await supabase
        .from(TABLES.PROFILES) // ✅ Updated to View
        .select("user_id, role, status")
        .eq("user_id", userId)
        .maybeSingle();

      // Buscar empresas normais
      const { data: myCompanies } = await supabase.rpc("get_user_accessible_companies");
      
      // ✅ OTIMIZAÇÃO: Usar o flag is_default retornado pela RPC ao invés de chamadas extras
      const defaultCompany = (myCompanies || []).find((c: unknown) => c.is_default);
      const defaultId = defaultCompany?.id || null;
      const defaultCode = defaultCompany?.code || null;

      return {
        userId: userId,
        role: profile?.role,
        status: profile?.status,
        companies: (myCompanies || []).map((c: unknown) => ({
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


  // 3. RESOLVER EFFECTIVE ID E ROLE
  const effectiveRole = useMemo(() => {
    // Se override de role manual (Modo Cargo)
    if (impersonatedRole && isRealSuperAdmin && !impersonatedUserId) {
      return impersonatedRole;
    }
    // Se modo usuário, vem do contextQuery
    return contextQuery.data?.role;
  }, [impersonatedRole, isRealAdmin, impersonatedUserId, contextQuery.data?.role]);

  const companiesList = useMemo(() => {
    return contextQuery.data?.companies || [];
  }, [contextQuery.data]);

  const effectiveCompanyId = useMemo(() => {
    // Se dados ainda carregando...
    if (contextQuery.isLoading) return overrideCompanyId;

    // Se override manual existe...
    if (overrideCompanyId) {
      // Validar se permitido na lista (seja real ou simulada)
      const exists = companiesList.some(c => c.id === overrideCompanyId);
      if (exists) return overrideCompanyId;
      
      // Se não existe na lista E não é Admin REAL (no modo simulação, somos o usuário), limpar
      // Mas se eu sou Admin Real apenas "brincando" de role, talvez eu queira manter?
      // Melhor segurança: Se estou simulando "Vendedor", e Vendedor não tem acesso a essa empresa, reseta.
      if (impersonatedUserId || impersonatedRole) {
         // Reset force se contexto não permitir
         // Mas cuidado com o loading
         if (companiesList.length > 0) return companiesList[0].id;
      }
    }

    return overrideCompanyId || contextQuery.data?.defaultCompanyId || companiesList[0]?.id || null;
  }, [overrideCompanyId, contextQuery.data, companiesList, impersonatedUserId, impersonatedRole]);

  // Sync effect
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    if (effectiveCompanyId) {
       // Only update local storage if it changed
       if (localStorage.getItem("currentCompanyId") !== effectiveCompanyId) {
         localStorage.setItem("currentCompanyId", effectiveCompanyId);
         
         const comp = companiesList.find(c => c.id === effectiveCompanyId);
         if (comp?.code) {
           localStorage.setItem("currentCompanyCode", comp.code);
           document.documentElement.setAttribute('data-company', comp.code);
           setOverrideCompanyCode(comp.code);
         }
         
         window.dispatchEvent(new CustomEvent('companyChanged', { 
            detail: { companyId: effectiveCompanyId } 
         }));
       }
    }
  }, [effectiveCompanyId, companiesList]);

  // FUNCTIONS to control Impersonation
  const setImpersonation = useCallback((type: 'role' | 'user' | 'clear', value?: string) => {
    if (!isRealSuperAdmin) return;

    if (type === 'clear') {
      localStorage.removeItem("impersonatedRole");
      localStorage.removeItem("impersonatedUserId");
      setImpersonatedRole(null);
      setImpersonatedUserId(null);
      queryClient.invalidateQueries({ queryKey: ["context-profile"] });
      return;
    }

    if (type === 'role' && value) {
      localStorage.setItem("impersonatedRole", value);
      localStorage.removeItem("impersonatedUserId"); // Mutual exclusive usually better
      setImpersonatedRole(value);
      setImpersonatedUserId(null);
    }

    if (type === 'user' && value) {
      localStorage.setItem("impersonatedUserId", value);
      localStorage.removeItem("impersonatedRole");
      setImpersonatedUserId(value);
      setImpersonatedRole(null);
    }
    
    // Force refresh
    queryClient.invalidateQueries({ queryKey: ["context-profile"] });
    setTimeout(() => window.location.reload(), 100); // Reload to ensure clean slate for hooks
  }, [isRealSuperAdmin, queryClient]);

  const isAdminEffective = useMemo(() => {
    // O "isAdmin" retornado pro app deve refletir o role EFETIVO (simulado)
    if (!effectiveRole) return false;
    return (ROLE_TO_LEVEL[effectiveRole.toLowerCase()] ?? 99) <= AccessLevel.LEVEL_1;
  }, [effectiveRole]);

  const setCompanyId = useCallback((id: string | null) => {
    setOverrideCompanyId(id);
    if (id) {
       const c = companiesList.find(x => x.id === id);
       if (c?.code) {
         setOverrideCompanyCode(c.code);
         localStorage.setItem("currentCompanyId", id);
         localStorage.setItem("currentCompanyCode", c.code);
         document.documentElement.setAttribute('data-company', c.code);
         notifyCompanyChange(id, c.code);
       }
    } else {
       localStorage.removeItem("currentCompanyId");
       localStorage.removeItem("currentCompanyCode");
    }
  }, [companiesList]);

  const effectiveCompanyCode = useMemo(() => {
     return companiesList.find(c => c.id === effectiveCompanyId)?.code || 
            contextQuery.data?.defaultCompanyCode ||
            null;
  }, [effectiveCompanyId, companiesList, contextQuery.data]);

  return {
    data: {
      userId: contextQuery.data?.userId || realUserQuery.data?.id || "",
      companyId: effectiveCompanyId,
      companyCode: effectiveCompanyCode,
      role: effectiveRole,
      status: contextQuery.data?.status,
      isImpersonating: !!(impersonatedRole || impersonatedUserId)
    },
    isLoading: contextQuery.isLoading || realUserQuery.isLoading,
    isCompanyScopeReady: !contextQuery.isLoading && !!effectiveRole,
    isAdmin: isAdminEffective,
    isRealAdmin, // Expose for UI controls
    isRealSuperAdmin,
    companies: companiesList,
    setCompanyId,
    setImpersonation // Expose control
  };
};