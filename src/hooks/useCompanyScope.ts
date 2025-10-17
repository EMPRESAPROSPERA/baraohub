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
  const [overrideCompanyId, setOverrideCompanyId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem("currentCompanyId") : null
  );

  const userQuery = useQuery({
    queryKey: ["user-company-profile"],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("No authenticated user");

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("company_id, role, status, companies(code)")
        .eq("user_id", user.user.id)
        .single();
      if (error) throw error;

      return {
        userId: user.user.id,
        companyId: profile?.company_id as string | null | undefined,
        companyCode: (profile?.companies as any)?.code as string | null | undefined,
        role: profile?.role as string | undefined,
        status: profile?.status as string | undefined,
      } as CompanyScopeData;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos de cache
    refetchOnWindowFocus: false,
  });

  // Buscar roles do user_roles (fonte de verdade)
  const userRolesQuery = useQuery({
    queryKey: ["user-roles", userQuery.data?.userId],
    queryFn: async () => {
      if (!userQuery.data?.userId) return [];
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userQuery.data.userId);
      
      if (error) throw error;
      return data.map(r => r.role);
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
      const hasAdminRole = roles.some(role => ["superadmin", "admin_grupo"].includes(role));
      
      // Debug log
      console.log('[useCompanyScope] Admin status:', { 
        userId: userQuery.data?.userId,
        roles,
        hasAdminRole,
        profileRole: userQuery.data?.role,
        isLoadingRoles: userRolesQuery.isLoading
      });
      
      return hasAdminRole;
    },
    [userRolesQuery.data, userRolesQuery.isLoading, userQuery.data?.userId, userQuery.data?.role]
  );

  const companiesQuery = useQuery<{ id: string; name: string; code: string | null }[]>({
    queryKey: ["companies-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("id, name, code").order("name");
      if (error) throw error;
      return data;
    },
    // Só buscar empresas se tiver userId E roles carregadas E for admin
    enabled: !!userQuery.data?.userId && !userRolesQuery.isLoading && isAdmin,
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
    if (overrideCompanyId) localStorage.setItem("currentCompanyId", overrideCompanyId);
    else localStorage.removeItem("currentCompanyId");
  }, [overrideCompanyId]);

  // Estabilizar setCompanyId com useCallback para evitar re-renders
  const setCompanyId = useCallback((id: string | null) => {
    console.log('[useCompanyScope] setCompanyId chamado:', { 
      newId: id, 
      currentOverride: overrideCompanyId,
      isAdmin 
    });
    
    setOverrideCompanyId(id);
    
    // Aplicar tema em tempo real ao trocar empresa (para admins)
    if (id) {
      const selectedCompany = companiesQuery.data?.find((c) => c.id === id);
      if (selectedCompany?.code) {
        console.log('[useCompanyScope] Aplicando tema empresa:', selectedCompany.code);
        document.documentElement.setAttribute('data-company', selectedCompany.code);
      }
    } else {
      document.documentElement.removeAttribute('data-company');
    }
  }, [companiesQuery.data, overrideCompanyId, isAdmin]);

  // Get company code for effective company
  const effectiveCompanyCode = useMemo(() => {
    if (isAdmin && overrideCompanyId) {
      return companiesQuery.data?.find(c => c.id === overrideCompanyId)?.code ?? null;
    }
    return userQuery.data?.companyCode ?? null;
  }, [isAdmin, overrideCompanyId, companiesQuery.data, userQuery.data?.companyCode]);

  // Aplicar tema automaticamente quando o código da empresa mudar
  useEffect(() => {
    console.log('[useCompanyScope] Tema da empresa:', { effectiveCompanyCode, effectiveCompanyId });
    
    if (effectiveCompanyCode) {
      document.documentElement.setAttribute('data-company', effectiveCompanyCode);
    } else {
      document.documentElement.removeAttribute('data-company');
    }
  }, [effectiveCompanyCode, effectiveCompanyId]);

  return {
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
};