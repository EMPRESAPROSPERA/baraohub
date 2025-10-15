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

  const isAdmin = useMemo(
    () => ["superadmin", "admin_grupo"].includes((userQuery.data?.role as string) || ""),
    [userQuery.data?.role]
  );

  const companiesQuery = useQuery<{ id: string; name: string; code: string | null }[]>({
    queryKey: ["companies-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("id, name, code").order("name");
      if (error) throw error;
      return data;
    },
    enabled: isAdmin,
    staleTime: 10 * 60 * 1000, // 10 minutos de cache
    refetchOnWindowFocus: false,
  });

  const effectiveCompanyId = useMemo(() => {
    if (isAdmin && overrideCompanyId) return overrideCompanyId;
    return userQuery.data?.companyId ?? null;
  }, [isAdmin, overrideCompanyId, userQuery.data?.companyId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (overrideCompanyId) localStorage.setItem("currentCompanyId", overrideCompanyId);
    else localStorage.removeItem("currentCompanyId");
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

  return {
    data: {
      userId: userQuery.data?.userId || "",
      companyId: effectiveCompanyId,
      companyCode: effectiveCompanyCode,
      role: userQuery.data?.role,
      status: userQuery.data?.status,
    },
    isLoading: userQuery.isLoading || companiesQuery.isLoading,
    isAdmin,
    companies: (companiesQuery.data || []) as CompanyOption[],
    setCompanyId,
  };
};