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
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/core/lib/supabase";
import { syncUserCompany, ensureCompanySync, notifyCompanyChange } from "@/core/utils/companySync";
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
}

export const useCompanyScope = () => {

  // Estado local sincronizado com localStorage para persistência imediata (Evita Flicker)
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyId") : null
  );

  // NOVO: Persistir também o código para aplicar tema imediatamente
  const [overrideCompanyCode, setOverrideCompanyCode] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyCode") : null
  );

  // Aplicar tema IMEDIATAMENTE ao montar, se tiver código cacheado
  useEffect(() => {
    if (typeof window !== "undefined" && overrideCompanyCode) {
      document.documentElement.setAttribute('data-company', overrideCompanyCode);
    }
  }, []); // Run once on mount

  // Sincronizar empresa ao montar o componente
  useEffect(() => {
    const initSync = async () => {
      await ensureCompanySync();
      
      // Recarregar override após sync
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
  }, []); // Executar apenas uma vez ao montar

  const userQuery = useQuery({
    queryKey: ["user-company-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("No authenticated user");

      // Buscar perfil + empresa vinculada via função segura
      const { data: profile, error: profileError } = await supabase
        .from("core_profiles")
        .select("user_id, role, status")
        .eq("user_id", user.user.id)
        .maybeSingle();
      
      if (profileError) {
        console.error('[useCompanyScope] Erro ao buscar perfil:', profileError);
        throw profileError;
      }

      // Buscar empresa padrão do usuário via funções RPC seguras
      const { data: userCompanyId, error: companyError } = await supabase
        .rpc('get_current_user_company_id');
      
      const { data: userCompanyCode, error: codeError } = await supabase
        .rpc('get_current_user_company_code');

      if (companyError) {
        console.error('[useCompanyScope] ❌ Erro ao buscar company_id:', companyError);
      }
      if (codeError) {
        console.error('[useCompanyScope] ❌ Erro ao buscar company_code:', codeError);
      }
      
      return {
        userId: user.user.id,
        companyId: userCompanyId || null,
        companyCode: userCompanyCode || null,
        role: profile?.role as string | undefined,
        status: profile?.status as string | undefined,
      } as CompanyScopeData;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos de cache
    refetchOnWindowFocus: false,
  });

  // Buscar role do core_profiles (fonte de verdade)
  const userRolesQuery = useQuery({
    queryKey: ["user-roles", userQuery.data?.userId],
    queryFn: async () => {
      if (!userQuery.data?.userId) return [];
      
      if (!userQuery.data?.userId) return [];
      
      
      // Buscar role do core_profiles
      const { data, error } = await supabase
        .from("core_profiles")
        .select("role, role_id")
        .eq("user_id", userQuery.data.userId)
        .maybeSingle();
      
      if (error) {
        console.error('[useCompanyScope] ❌ Erro ao buscar profile:', error);
        throw error;
      }
      
      if (!data || !data.role) {
        return [];
      }
      
      // Retornar role como array (pode ser string do enum ou buscar da role_id)
      const roleName = data.role;
      return [roleName];
    },
    enabled: !!userQuery.data?.userId,
    staleTime: 10 * 60 * 1000, // 10 minutos
    refetchOnWindowFocus: false,
  });

  const isAdmin = useMemo(
    () => {
      // Se ainda está carregando, retornar false para evitar alternância
      if (userRolesQuery.isLoading || !userQuery.data?.userId) {
        return false;
      }
      
      const roles = userRolesQuery.data || [];
      
      const hasAdminRole = roles.some(role => {
        const level = ROLE_TO_LEVEL[role?.toLowerCase()] ?? 99; // 99 = sem acesso
        return level <= AccessLevel.LEVEL_1; // 0 (SuperAdmin) ou 1 (Admin)
      });
      
      return hasAdminRole;
    },
    [userRolesQuery.data, userRolesQuery.isLoading, userQuery.data?.userId]
  );

  const companiesQuery = useQuery<{ id: string; name: string; code: string | null }[]>({
    queryKey: ["companies-list"],
    queryFn: async () => {
      
      const { data, error } = await supabase
        .from("core_hub_companies") // Utilizando tabela legado para manter compatibilidade de ID com dados existentes
        .select("id, trade_name, legal_name, code")
        .order("trade_name");
      
      if (error) {
        console.error('[useCompanyScope] ❌ Erro ao buscar empresas:', error);
        throw error;
      }
      
      // Mapear para formato esperado
      const companies = (data || []).map(c => ({
        id: c.id,
        name: c.trade_name || c.legal_name || 'Sem nome',
        code: c.code
      }));
      
      return companies;
    },
    // Buscar empresas sempre que tiver userId (filtraremos no retorno)
    enabled: !!userQuery.data?.userId && !userRolesQuery.isLoading,
    staleTime: 10 * 60 * 1000, // 10 minutos de cache
    refetchOnWindowFocus: false,
  });

  const effectiveCompanyId = useMemo(() => {
    // ⚡ OPTIMISTIC: Se tiver override local e estiver carregando, usar ele para evitar flicker
    if (userRolesQuery.isLoading || companiesQuery.isLoading) {
       return overrideCompanyId || userQuery.data?.companyId || null;
    }

    // Se admin com override, verificar se a empresa existe
    if (isAdmin && overrideCompanyId) {
      // CRÍTICO: Só validar se companies já carregou E TEM DADOS (evita limpar override prematuramente)
      if (companiesQuery.data && companiesQuery.status === 'success' && companiesQuery.data.length > 0) {
        const companyExists = companiesQuery.data.some(c => c.id === overrideCompanyId);
        if (!companyExists) {
          // Só limpa se a lista foi carregada com sucesso e a empresa não está nela
          setOverrideCompanyId(null);
          setOverrideCompanyCode(null);
          return userQuery.data?.companyId ?? null;
        }
      }
      // Retornar override mesmo se companies ainda estiver carregando
      return overrideCompanyId;
    }
    
    // 🔒 SEGURANÇA: Se não é admin, IGNORAR qualquer override em localStorage
    // Sempre usar a empresa padrão do RPC (proteção contra tentativas de burlar o sistema)
    // Só validar se já carregou tudo (evita falsos positivos durante loading)
    if (!isAdmin && !userRolesQuery.isLoading && overrideCompanyId && overrideCompanyId !== userQuery.data?.companyId) {
      
      // Limpar override inválido
      setOverrideCompanyId(null);
      setOverrideCompanyCode(null);
      localStorage.removeItem("currentCompanyId");
      localStorage.removeItem("currentCompanyCode");
    }
    
    return userQuery.data?.companyId ?? null;
  }, [isAdmin, overrideCompanyId, userQuery.data?.companyId, companiesQuery.data, companiesQuery.status, userRolesQuery.isLoading, companiesQuery.isLoading]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    
    if (overrideCompanyId) {
      localStorage.setItem("currentCompanyId", overrideCompanyId);
      
      // Disparar evento customizado para sincronizar outros componentes
      window.dispatchEvent(new CustomEvent('companyChanged', { 
        detail: { companyId: overrideCompanyId } 
      }));
    } else {
      localStorage.removeItem("currentCompanyId");
    }
    
    if (overrideCompanyCode) {
      localStorage.setItem("currentCompanyCode", overrideCompanyCode);
    } else {
      localStorage.removeItem("currentCompanyCode");
    }

  }, [overrideCompanyId, overrideCompanyCode]);

  // Escutar mudanças de empresa de outros componentes
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const handleCompanyChange = (event: CustomEvent) => {
      const newCompanyId = event.detail.companyId;
      
      // Só atualizar se for diferente
      if (newCompanyId !== overrideCompanyId) {
        setOverrideCompanyId(newCompanyId);
      }
    };
    
    window.addEventListener('companyChanged', handleCompanyChange as EventListener);
    
    return () => {
      window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
    };
  }, [overrideCompanyId]);

  // Estabilizar setCompanyId com useCallback para evitar re-renders
  const setCompanyId = useCallback((id: string | null) => {
    setOverrideCompanyId(id);
    
    // Aplicar tema em tempo real ao trocar empresa (para admins)
    if (id) {
      const selectedCompany = companiesQuery.data?.find((c) => c.id === id);
      if (selectedCompany?.code) {
        document.documentElement.setAttribute('data-company', selectedCompany.code);
        // Persistir código para proxima sessão
        setOverrideCompanyCode(selectedCompany.code);
        localStorage.setItem("currentCompanyCode", selectedCompany.code);
        
        // Notificar mudança usando sistema centralizado
        notifyCompanyChange(id, selectedCompany.code);
      }
    } else {
      document.documentElement.removeAttribute('data-company');
      localStorage.removeItem("currentCompanyId");
      localStorage.removeItem("currentCompanyCode");
      setOverrideCompanyCode(null);
    }
  }, [companiesQuery.data]);

  // Get company code for effective company
  const effectiveCompanyCode = useMemo(() => {
    
    // ⚡ OPTIMISTIC: Retornar código do cache enquanto carrega
    if (overrideCompanyCode && (userRolesQuery.isLoading || companiesQuery.isLoading)) {
      return overrideCompanyCode;
    }

    if (isAdmin && overrideCompanyId) {
      const foundCompany = companiesQuery.data?.find(c => c.id === overrideCompanyId);
      return foundCompany?.code ?? overrideCompanyCode ?? null; // Fallback para cache se query falhar
    }
    
    return userQuery.data?.companyCode ?? null;
  }, [isAdmin, overrideCompanyId, companiesQuery.data, userQuery.data?.companyCode, overrideCompanyCode, userRolesQuery.isLoading, companiesQuery.isLoading]);

  // Aplicar tema automaticamente quando o código da empresa mudar
  useEffect(() => {
    if (effectiveCompanyCode) {
      document.documentElement.setAttribute('data-company', effectiveCompanyCode);
    } else {
      // document.documentElement.removeAttribute('data-company'); // Não remover agressivamente para evitar flash
    }
  }, [effectiveCompanyCode]);

  // Flag indicando se o scope está completamente carregado
  const isCompanyScopeReady = useMemo(() => {
    // Pronto se não estiver carregando e tivermos dados do usuário
    const ready = !userQuery.isLoading 
      && !userRolesQuery.isLoading 
      && !!userQuery.data?.userId;
    
    return ready;
  }, [userQuery.isLoading, userRolesQuery.isLoading, userQuery.data?.userId, effectiveCompanyId]);

  const returnData = useMemo(() => ({
    data: {
      userId: userQuery.data?.userId || "",
      companyId: effectiveCompanyId,
      companyCode: effectiveCompanyCode,
      role: userQuery.data?.role,
      status: userQuery.data?.status,
    },
    isLoading: userQuery.isLoading || companiesQuery.isLoading || userRolesQuery.isLoading,
    isCompanyScopeReady,
    isAdmin,
    companies: (companiesQuery.data || []) as CompanyOption[],
    setCompanyId,
  }), [
    userQuery.data, 
    effectiveCompanyId, 
    effectiveCompanyCode, 
    userQuery.isLoading, 
    companiesQuery.isLoading, 
    userRolesQuery.isLoading, 
    isCompanyScopeReady, 
    isAdmin, 
    companiesQuery.data, 
    setCompanyId
  ]);

  return returnData;
};