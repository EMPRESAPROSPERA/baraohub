/**
 * UPDATED: 2025-10-27 - Sistema NOVO (core_hub_companies)
 * 
 * ✅ USA: core_hub_companies (sistema novo multi-tenant)
 * ✅ USA: core_profiles.role (enum direto)
 * ⚠️ ANTIGO: companies (tabela legado - DEPRECATED)
 * 
 * Ver documentação completa: DATABASE_SYSTEMS.md
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
  console.log('[useCompanyScope] 🚀 Hook iniciado');
  
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyId") : null
  );

  const userQuery = useQuery({
    queryKey: ["user-company-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("No authenticated user");

      const { data: profile, error } = await supabase
        .from("core_profiles")
        .select("user_id, role, status")
        .eq("user_id", user.user.id)
        .maybeSingle();
      
      if (error) {
        console.error('[useCompanyScope] Erro ao buscar perfil:', error);
        throw error;
      }

      // Buscar empresa associada ao usuário (para usuários não-admin)
      let userCompanyId: string | null = null;
      let userCompanyCode: string | null = null;

      if (profile?.role && !['superadmin', 'admin'].includes(profile.role)) {
        console.log('[useCompanyScope] Usuário não é admin, buscando empresa associada...');
        
        // Buscar empresa padrão do usuário
        const { data: userCompany } = await supabase
          .from('core_hub_user_companies')
          .select('company_id, core_hub_companies!inner(id, code)')
          .eq('user_id', user.user.id)
          .eq('is_default', true)
          .maybeSingle();

        if (userCompany) {
          userCompanyId = userCompany.company_id;
          userCompanyCode = (userCompany as any).core_hub_companies?.code || null;
          console.log('[useCompanyScope] ✅ Empresa encontrada:', { userCompanyId, userCompanyCode });
        } else {
          // Se não tem empresa padrão, buscar primeira empresa associada
          const { data: firstCompany } = await supabase
            .from('core_hub_user_companies')
            .select('company_id, core_hub_companies!inner(id, code)')
            .eq('user_id', user.user.id)
            .order('created_at', { ascending: true })
            .limit(1)
            .maybeSingle();

          if (firstCompany) {
            userCompanyId = firstCompany.company_id;
            userCompanyCode = (firstCompany as any).core_hub_companies?.code || null;
            console.log('[useCompanyScope] ✅ Primeira empresa encontrada:', { userCompanyId, userCompanyCode });
          } else {
            console.warn('[useCompanyScope] ⚠️ Usuário não tem empresa associada!');
          }
        }
      }

      return {
        userId: user.user.id,
        companyId: userCompanyId,
        companyCode: userCompanyCode,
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
      
      console.log('[useCompanyScope] 🔍 Buscando role para user:', userQuery.data.userId);
      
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
      
      console.log('[useCompanyScope] ✅ Profile encontrado:', data);
      
      if (!data || !data.role) {
        console.log('[useCompanyScope] ⚠️ User não tem role definida');
        return [];
      }
      
      // Retornar role como array (pode ser string do enum ou buscar da role_id)
      const roleName = data.role;
      
      console.log('[useCompanyScope] 📊 Role processada:', [roleName]);
      
      return [roleName];
    },
    enabled: !!userQuery.data?.userId,
    staleTime: 10 * 60 * 1000, // 10 minutos
    refetchOnWindowFocus: false,
  });

  const isAdmin = useMemo(
    () => {
      console.log('[useCompanyScope] 🔑 Calculando isAdmin:', {
        isLoading: userRolesQuery.isLoading,
        hasUserId: !!userQuery.data?.userId,
        roles: userRolesQuery.data
      });
      
      // Se ainda está carregando, retornar false para evitar alternância
      if (userRolesQuery.isLoading || !userQuery.data?.userId) {
        console.log('[useCompanyScope] ⏳ isAdmin = false (ainda carregando)');
        return false;
      }
      
      const roles = userRolesQuery.data || [];
      const hasAdminRole = roles.some(role => ["superadmin", "admin_grupo"].includes(role));
      
      console.log('[useCompanyScope] 🎯 isAdmin =', hasAdminRole, '| Roles:', roles);
      
      return hasAdminRole;
    },
    [userRolesQuery.data, userRolesQuery.isLoading, userQuery.data?.userId]
  );

  const companiesQuery = useQuery<{ id: string; name: string; code: string | null }[]>({
    queryKey: ["companies-list"],
    queryFn: async () => {
      console.log('[useCompanyScope] 🏢 Buscando empresas do sistema NOVO (core_hub_companies)...');
      
      const { data, error } = await supabase
        .from("core_hub_companies")
        .select("id, trade_name, legal_name, code")
        .order("trade_name");
      
      if (error) {
        console.error('[useCompanyScope] ❌ Erro ao buscar empresas:', error);
        throw error;
      }
      
      console.log('[useCompanyScope] ✅ Empresas encontradas (sistema novo):', data?.length || 0);
      
      // Mapear para formato esperado
      const companies = (data || []).map(c => ({
        id: c.id,
        name: c.trade_name || c.legal_name || 'Sem nome',
        code: c.code
      }));
      
      console.log('[useCompanyScope] 📊 Empresas processadas:', companies);
      
      return companies;
    },
    // Buscar empresas sempre que tiver userId (filtraremos no retorno)
    enabled: !!userQuery.data?.userId && !userRolesQuery.isLoading,
    staleTime: 10 * 60 * 1000, // 10 minutos de cache
    refetchOnWindowFocus: false,
  });

  const effectiveCompanyId = useMemo(() => {
    // Se admin com override, verificar se a empresa existe
    if (isAdmin && overrideCompanyId) {
      // CRÍTICO: Só validar se companies já carregou (evita limpar override prematuramente)
      if (companiesQuery.data && companiesQuery.status === 'success') {
        const companyExists = companiesQuery.data.some(c => c.id === overrideCompanyId);
        if (!companyExists) {
          console.warn('[useCompanyScope] Override inválido detectado:', overrideCompanyId);
          setOverrideCompanyId(null);
          return userQuery.data?.companyId ?? null;
        }
      }
      // Retornar override mesmo se companies ainda estiver carregando
      return overrideCompanyId;
    }
    return userQuery.data?.companyId ?? null;
  }, [isAdmin, overrideCompanyId, userQuery.data?.companyId, companiesQuery.data, companiesQuery.status]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    
    if (overrideCompanyId) {
      localStorage.setItem("currentCompanyId", overrideCompanyId);
      console.log('[useCompanyScope] 💾 localStorage atualizado:', overrideCompanyId);
      
      // Disparar evento customizado para sincronizar outros componentes
      window.dispatchEvent(new CustomEvent('companyChanged', { 
        detail: { companyId: overrideCompanyId } 
      }));
    } else {
      localStorage.removeItem("currentCompanyId");
    }
  }, [overrideCompanyId]);

  // Escutar mudanças de empresa de outros componentes
  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const handleCompanyChange = (event: CustomEvent) => {
      const newCompanyId = event.detail.companyId;
      console.log('[useCompanyScope] 📡 Recebeu mudança de empresa:', newCompanyId);
      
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
      }
    } else {
      document.documentElement.removeAttribute('data-company');
    }
  }, [companiesQuery.data]);

  // Get company code for effective company
  const effectiveCompanyCode = useMemo(() => {
    if (isAdmin && overrideCompanyId) {
      return companiesQuery.data?.find(c => c.id === overrideCompanyId)?.code ?? null;
    }
    return userQuery.data?.companyCode ?? null;
  }, [isAdmin, overrideCompanyId, companiesQuery.data, userQuery.data?.companyCode]);

  // Aplicar tema automaticamente quando o código da empresa mudar
  useEffect(() => {
    if (effectiveCompanyCode) {
      document.documentElement.setAttribute('data-company', effectiveCompanyCode);
    } else {
      document.documentElement.removeAttribute('data-company');
    }
  }, [effectiveCompanyCode]);

  const returnData = {
    data: {
      userId: userQuery.data?.userId || "",
      companyId: effectiveCompanyId,
      companyCode: effectiveCompanyCode,
      role: userQuery.data?.role,
      status: userQuery.data?.status,
    },
    isLoading: userQuery.isLoading || companiesQuery.isLoading || userRolesQuery.isLoading,
    isAdmin,
    companies: (companiesQuery.data || []) as CompanyOption[],
    setCompanyId,
  };

  console.log('[useCompanyScope] 📤 Retornando:', {
    isLoading: returnData.isLoading,
    isAdmin: returnData.isAdmin,
    companies: returnData.companies.length,
    companyId: returnData.data.companyId
  });

  return returnData;
};