import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTheme } from "next-themes";
import { useSidebarPreference } from "@/core/hooks/useSidebarPreference";
import { useBackendHealthPreference } from "@/core/hooks/useBackendHealthPreference";
import { useImpersonationPreference } from "@/core/hooks/useImpersonationPreference";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useIsSuperAdmin } from "@/core/modules/users/hooks/useUserPermissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Separator } from "@/core/ui/library/separator";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { 
  AlertTriangle,
  ArrowLeft, 
  Bell, 
  Bot,
  CheckCircle, 
  Database, 
  Edit, 
  Lock,
  MoreHorizontal,
  Paintbrush,
  Save,
  Settings,
  Shield,
  Trash2,
  User,
  Users,
  Zap
} from "lucide-react";
import { mapAnyRoleToCoreRole } from "@/core/modules/users/adapters/roleAdapter";
import { OFFICIAL_ROLES_ARRAY, getRoleMetadata, mapLegacyRoleToOfficial } from "@/core/modules/users/types/officialRoles";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import MetaAdsIntegration from "@/modules/plataforma/configuracoes/_base/components/integrations/MetaAdsIntegration";
import GoogleAdsIntegration from "@/modules/plataforma/configuracoes/_base/components/integrations/GoogleAdsIntegration";
import SecurityAuditDashboard from "@/core/modules/users/components/SecurityAuditDashboard";
import CompanyUserManager from "@/core/modules/users/components/CompanyUserManager";
import { SystemSelectorModal } from "@/modules/plataforma/configuracoes/_base/components/SystemSelectorModal";
import { BusinessTypeSelector } from "@/core/feature-flags/components/BusinessTypeSelector";
import { ThemeBuilder } from "./ThemeBuilder";
import ThemeCustomizer from "./ThemeCustomizer";
import RoleManager from "./RoleManager";
import SystemAssistant from "./SystemAssistant";
import { LogicBuilderPage } from "./LogicBuilderPage";
import { SettingsSidebar } from "../components/SettingsSidebar";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";

interface CompanySettings {
  name: string;
  code: string;
}

interface UserSettings {
  name: string;
  email: string;
  role: string;
}

interface NotificationSettings {
  email_notifications: boolean;
  push_notifications: boolean;
  low_stock_alerts: boolean;
  order_updates: boolean;
  
}

interface SystemSettings {
  theme: string;
  language: string;
  timezone: string;
  showSidebar: boolean;
  showBackendHealth: boolean;
  showImpersonation: boolean;
}

const getProfileDisplayName = (profile: any) => {
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
  return profile?.name || fullName || profile?.email || '';
};

const Configuracoes = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("perfil");
  const [metaAdsConnected, setMetaAdsConnected] = useState(false);
  const [googleAdsConnected, setGoogleAdsConnected] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [systemSelectorOpen, setSystemSelectorOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUserRole, setSelectedUserRole] = useState("");
  const [selectedUserCompanies, setSelectedUserCompanies] = useState<string[]>([]);
  const [selectedUserFirstName, setSelectedUserFirstName] = useState("");
  const [selectedUserLastName, setSelectedUserLastName] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const { theme, setTheme } = useTheme();
  const { isSidebarVisible, setSidebarVisible } = useSidebarPreference();
  const { isBackendHealthVisible, setBackendHealthVisible } = useBackendHealthPreference();
  const { isImpersonationEnabled, setImpersonationEnabled } = useImpersonationPreference();
  const { data: companyScopeData, companies: scopedCompanies } = useCompanyScope();
  const isSuperAdmin = useIsSuperAdmin();
  
  console.log('[Configuracoes] Render. isSuperAdmin:', isSuperAdmin);

  const { register: registerUser, handleSubmit: handleSubmitUser, setValue: setUserValue } = useForm<UserSettings>();
  const { register: registerCompany, handleSubmit: handleSubmitCompany, setValue: setCompanyValue } = useForm<CompanySettings>();
  const { register: registerSystem, handleSubmit: handleSubmitSystem, setValue: setSystemValue, control: systemControl } = useForm<SystemSettings>({
    defaultValues: {
      theme: theme || 'system',
      language: 'pt-br',
      timezone: 'america/sao_paulo',
      showSidebar: isSidebarVisible ?? false,
      showBackendHealth: isBackendHealthVisible ?? false,
      showImpersonation: isImpersonationEnabled ?? false
    }
  });

  // Fetch user profile
  const { data: userProfile, isLoading: isLoadingProfile, isError: isProfileError, error: profileError } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user?.id) {
        throw new Error('User not authenticated');
      }
      
      const { data: profile, error } = await supabase
        .from(TABLES.PROFILES)
        .select('*')
        .eq('user_id', user.user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        throw error;
      }

      // If no profile found, we don't throw, just return null. 
      // The UI can handle empty values or we could trigger a create flow if needed.
      if (profile) {
        setUserValue('name', getProfileDisplayName(profile));
        setUserValue('email', profile.email);
        setUserValue('role', profile.role);
      }

      return profile;
    },
    retry: 1, // Reduce retries for faster feedback
    retryDelay: 1000
  });

  // Check if user is admin - moved before other queries to avoid conditional hooks
  const isGroupAdmin = userProfile?.role === 'admin_grupo';
  // ✅ Libera o papel oficial "admin" (Barão dos Móveis pediu — escopo empresa ativa)
  const mappedCoreRole = mapAnyRoleToCoreRole(userProfile?.role);
  const isCompanyAdmin = !isSuperAdmin && !isGroupAdmin && mappedCoreRole === 'admin';
  const isAdmin = isSuperAdmin || isGroupAdmin || isCompanyAdmin;
  const activeCompanyId = companyScopeData?.companyId || userProfile?.hub_company_id || null;

  // Fetch all users (admin only) - sempre executado, mas enabled baseado em isAdmin
  const { data: allUsers, refetch: refetchUsers } = useQuery({
    queryKey: ['all-users', activeCompanyId, userProfile?.role],
    queryFn: async () => {
      let query = supabase
        .from(TABLES.PROFILES)
        .select('*');

      // Se for admin do grupo OU admin de empresa (não superadmin), filtrar apenas usuários da empresa ativa
      if ((isGroupAdmin || isCompanyAdmin) && !isSuperAdmin && activeCompanyId) {
        query = query.eq('hub_company_id', activeCompanyId);
      }

      const { data: users, error } = await query.order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching users:', error);
        throw error;
      }
      
      const { data: userCompanies, error: ucError } = await supabase
        .from(TABLES.CORE_USER_COMPANIES)
        .select('user_id, company_id');
        
      if (ucError) {
        console.error('Error fetching user_companies:', ucError);
      }
      
      const usersWithCompanies = users?.map(u => {
        const linkedCompanyIds = userCompanies?.filter(uc => uc.user_id === u.user_id)?.map(uc => uc.company_id) || [];
        return {
          ...u,
          companyIds: linkedCompanyIds
        };
      });
      
      console.log('[AllUsers] Usuários carregados com empresas:', usersWithCompanies?.map(u => ({ email: u.email, role: u.role, companies: u.companyIds })));
      
      return usersWithCompanies || [];
    },
    enabled: isAdmin && !!userProfile,
    staleTime: 0, // Força recarregamento dos dados
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  // Fetch companies - sempre executado, mas enabled baseado em isAdmin
  const { data: companies } = useQuery({
    queryKey: ['companies', activeCompanyId, userProfile?.role],
    queryFn: async () => {
      // ✅ PADRÃO OURO: Utilizar RPC para garantir consistência com o resto do sistema
      const { data, error } = await supabase.rpc('get_user_accessible_companies');
      
      if (error) {
        console.error('Error fetching companies:', error);
        throw error;
      }
      
      // Mapear para o formato esperado pelo componente
      return (data || []).map((c: unknown) => ({
        id: c.id,
        code: c.code,
        name: c.trade_name,
        // Manter outros campos se existirem na RPC
        ...c
      }));
    },
    enabled: isAdmin && !!userProfile,
    staleTime: 5 * 60 * 1000 // Cache por 5m para evitar flicker
  });
  const availableCompanies = companies?.length ? companies : scopedCompanies;

  // Removed aggressive redirect to prevent loops on refresh
  // useEffect(() => {
  //   if (!isLoadingProfile && !userProfile) {
  //     // navigate('/auth');
  //     console.warn('[Configuracoes] userProfile missing but redirect disabled for debugging.');
  //   }
  // }, [isLoadingProfile, userProfile, navigate]);

  const updateUserMutation = useMutation({
    mutationFn: async (data: UserSettings) => {
      const { data: user } = await supabase.auth.getUser();
      const { error } = await supabase
        .from(TABLES.PROFILES)
        .update({
          name: data.name,
          email: data.email
        })
        .eq('user_id', user.user?.id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Perfil atualizado",
        description: "Suas informações foram salvas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar perfil",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update user role mutation
  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role, companyIds, firstName, lastName }: { userId: string; role: unknown; companyIds?: string[]; firstName?: string; lastName?: string }) => {
      const mappedRole = mapAnyRoleToCoreRole(role);
      
      console.log('[UpdateRole] Mapeando role:', { original: role, mapped: mappedRole });
      
      const profileUpdate: Record<string, unknown> = { role: mappedRole };
      if (typeof firstName === 'string') profileUpdate.first_name = firstName.trim() || null;
      if (typeof lastName === 'string') profileUpdate.last_name = lastName.trim() || null;

      const { error: roleError } = await supabase
        .from(TABLES.PROFILES)
        .update(profileUpdate)
        .eq('user_id', userId);

      if (roleError) {
        console.error('[UpdateRole] Erro ao atualizar role/nome:', roleError);
        throw roleError;
      }
      
      console.log('[UpdateRole] Role/nome atualizado com sucesso');

      if (companyIds && companyIds.length > 0) {
        // Exclui os relacionamentos atuais que não estão na nova lista
        await supabase
          .from(TABLES.CORE_USER_COMPANIES)
          .delete()
          .eq('user_id', userId)
          .not('company_id', 'in', `(${companyIds.join(',')})`);
          
        // Verifica relacionamentos que já existem
        const { data: existingAssoc } = await supabase
          .from(TABLES.CORE_USER_COMPANIES)
          .select('company_id')
          .eq('user_id', userId);
          
        const existingIds = existingAssoc?.map(a => a.company_id) || [];
        
        // Separa os novos IDs que precisam ser criados
        const newIds = companyIds.filter(id => !existingIds.includes(id));
        
        if (newIds.length > 0) {
          const insertData = newIds.map(cId => ({
            user_id: userId,
            company_id: cId,
            is_default: existingIds.length === 0 && cId === newIds[0] // Defina como padrão apenas se não havia nenhum
          }));
          
          const { error: companyError } = await supabase
            .from(TABLES.CORE_USER_COMPANIES)
            .insert(insertData);

          if (companyError) throw companyError;
        }
      } else {
         // Se array estiver limpo, removemos todos
         await supabase
          .from(TABLES.CORE_USER_COMPANIES)
          .delete()
          .eq('user_id', userId);
      }
    },
    onSuccess: async () => {
      console.log('[UpdateRole] Invalidando queries e fechando dialog');
      await queryClient.invalidateQueries({ queryKey: ['all-users'] });
      await refetchUsers();
      toast({
        title: "Perfil atualizado",
        description: "O perfil do usuário foi atualizado com sucesso.",
      });
      setEditUserDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar perfil",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('user-management', {
        body: {
          action: 'delete_user',
          userId: userId
        }
      });

      if (error) {
        // supabase.functions.invoke não expõe o body em erros não-2xx.
        // Lemos manualmente para mostrar a mensagem real vinda do edge function.
        let msg = error.message;
        try {
          const ctx = (error as unknown as { context?: Response }).context;
          if (ctx && typeof ctx.json === 'function') {
            const body = await ctx.clone().json();
            if (body?.error) msg = body.error;
          }
        } catch {
          // mantém msg padrão
        }
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);

      return data;
    },
    onSuccess: () => {
      toast({
        title: "Usuário excluído",
        description: "O usuário foi excluído permanentemente do sistema.",
      });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir usuário",
        description: error.message,
        variant: "destructive",
      });
    }
  });


  // Freeze/Unfreeze user mutation
  const toggleUserStatusMutation = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: 'approved' | 'rejected' }) => {
      const { error } = await supabase
        .from(TABLES.PROFILES)
        .update({ status })
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: (_, { status }) => {
      toast({
        title: status === 'rejected' ? "Usuário congelado" : "Usuário descongelado",
        description: `O usuário foi ${status === 'rejected' ? 'congelado' : 'reativado'} com sucesso.`,
      });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao alterar status",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // System settings mutation
  const updateSystemMutation = useMutation({
    mutationFn: async (data: SystemSettings) => {
      if (data.theme) {
        setTheme(data.theme);
      }
      if (typeof data.showSidebar === 'boolean') {
        setSidebarVisible(data.showSidebar);
      }
      if (typeof data.showBackendHealth === 'boolean') {
        setBackendHealthVisible(data.showBackendHealth);
      }
      if (typeof data.showImpersonation === 'boolean') {
        setImpersonationEnabled(data.showImpersonation);
      }
      const { theme: _, showSidebar: __, showBackendHealth: ___, showImpersonation: ____, ...otherSettings } = data;
      localStorage.setItem('systemSettings', JSON.stringify(otherSettings));
      await new Promise(resolve => setTimeout(resolve, 500));
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Configurações salvas",
        description: "As configurações do sistema foram atualizadas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar configurações",
        description: "Não foi possível salvar as configurações do sistema.",
        variant: "destructive",
      });
    }
  });

  // Approval mutation
  const approveUserMutation = useMutation({
    mutationFn: async ({ userId, companyId }: { userId: string; companyId: string }) => {
      const { data: user } = await supabase.auth.getUser();

      // 1) Aprova o perfil e fixa a empresa hub do usuário
      const { error: profileError } = await supabase
        .from(TABLES.PROFILES)
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user.user?.id,
          hub_company_id: companyId,
        })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // 2) Garante exclusividade: remove vínculos anteriores
      const { error: deleteError } = await supabase
        .from(TABLES.CORE_USER_COMPANIES)
        .delete()
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      // 3) Cria o vínculo único com a empresa selecionada pelo admin
      const { error: companyError } = await supabase
        .from(TABLES.CORE_USER_COMPANIES)
        .insert({
          user_id: userId,
          company_id: companyId,
          is_default: true,
        });

      if (companyError) throw companyError;
    },
    onSuccess: () => {
      toast({
        title: "Cadastro aprovado",
        description: "Usuário aprovado com sucesso e pode fazer login.",
      });
      setApprovalDialogOpen(false);
      setSelectedCompany("");
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
      refetchUsers();
    },
    onError: (error) => {
      toast({
        title: "Erro na aprovação",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Approve specific user mutation
  const approveSpecificUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data: user } = await supabase.auth.getUser();
      const { error } = await supabase
        .from(TABLES.PROFILES)
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user.user?.id
        })
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Usuário aprovado",
        description: "O usuário foi aprovado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
    onError: (error) => {
      toast({
        title: "Erro na aprovação",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmitUser = (data: UserSettings) => {
    updateUserMutation.mutate(data);
  };

  const onSubmitSystem = (data: SystemSettings) => {
    updateSystemMutation.mutate(data);
  };

  const handleApprovalForUser = (userId: string) => {
    if (!selectedCompany) {
      toast({
        title: "Seleção obrigatória",
        description: "Selecione uma empresa antes de aprovar o cadastro.",
        variant: "destructive",
      });
      return;
    }
    approveUserMutation.mutate({ userId, companyId: selectedCompany });
  };

  const handleMetaAdsConnect = async (accessToken: string) => {
    try {
      if (!activeCompanyId) throw new Error('Empresa ativa não encontrada');

      const { error } = await supabase
        .from(TABLES.MARKETING_ADS_INTEGRATIONS)
        .upsert([{
          company_id: activeCompanyId,
          platform: 'meta',
          access_token: accessToken,
          is_active: true,
          sync_status: 'pending'
        }]);

      if (error) throw error;
      
      setMetaAdsConnected(true);
      toast({
        title: "Meta Ads conectado",
        description: "Integração configurada e salva no sistema.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro ao conectar Meta Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleMetaAdsDisconnect = async () => {
    try {
      if (!activeCompanyId) throw new Error('Empresa ativa não encontrada');

      const { error } = await supabase
        .from(TABLES.MARKETING_ADS_INTEGRATIONS)
        .update({ is_active: false })
        .eq('company_id', activeCompanyId)
        .eq('platform', 'meta');

      if (error) throw error;
      
      setMetaAdsConnected(false);
      toast({
        title: "Meta Ads desconectado",
        description: "Integração foi desabilitada.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro ao desconectar Meta Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGoogleAdsConnect = async (clientId: string, clientSecret: string) => {
    try {
      if (!activeCompanyId) throw new Error('Empresa ativa não encontrada');

      const { error } = await supabase
        .from(TABLES.MARKETING_ADS_INTEGRATIONS)
        .upsert([{
          company_id: activeCompanyId,
          platform: 'google',
          client_id: clientId,
          client_secret: clientSecret,
          is_active: true,
          sync_status: 'pending'
        }]);

      if (error) throw error;
      
      setGoogleAdsConnected(true);
      toast({
        title: "Google Ads conectado",
        description: "Integração configurada e salva no sistema.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro ao conectar Google Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGoogleAdsDisconnect = async () => {
    try {
      if (!activeCompanyId) throw new Error('Empresa ativa não encontrada');

      const { error } = await supabase
        .from(TABLES.MARKETING_ADS_INTEGRATIONS)
        .update({ is_active: false })
        .eq('company_id', activeCompanyId)
        .eq('platform', 'google');

      if (error) throw error;
      
      setGoogleAdsConnected(false);
      toast({
        title: "Google Ads desconectado",
        description: "Integração foi desabilitada.",
      });
    } catch (error: unknown) {
      toast({
        title: "Erro ao desconectar Google Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditUser = async (userId: string, currentRole: string, currentCompanyId?: string, userObj?: any) => {
    setSelectedUserId(userId);
    setSelectedUserRole(mapLegacyRoleToOfficial(currentRole));
    setSelectedUserFirstName(userObj?.first_name || '');
    setSelectedUserLastName(userObj?.last_name || '');
    setEditUserDialogOpen(true);
    
    // Buscar todas as empresas que este usuário já pertence
    const { data } = await supabase
      .from(TABLES.CORE_USER_COMPANIES)
      .select('company_id')
      .eq('user_id', userId);
      
    if (data && data.length > 0) {
      setSelectedUserCompanies(data.map(d => d.company_id));
    } else if (currentCompanyId) {
      setSelectedUserCompanies([currentCompanyId]);
    } else {
      setSelectedUserCompanies([]);
    }
  };

  const handleUpdateUserRole = () => {
    if (!selectedUserId || !selectedUserRole) return;
    updateUserRoleMutation.mutate({
      userId: selectedUserId,
      role: selectedUserRole,
      companyIds: selectedUserCompanies,
      firstName: selectedUserFirstName,
      lastName: selectedUserLastName,
    });
  };

  const handleDeleteUser = (userId: string) => {
    if (confirm("Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.")) {
      deleteUserMutation.mutate(userId);
    }
  };

  const handleToggleUserStatus = (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'approved' ? 'rejected' : 'approved';
    const action = newStatus === 'rejected' ? 'congelar' : 'descongelar';
    
    if (confirm(`Tem certeza que deseja ${action} este usuário?`)) {
      toggleUserStatusMutation.mutate({ userId, status: newStatus });
    }
  };

  const handleApproveUser = (userId: string) => {
    const defaultCompanyId = availableCompanies?.[0]?.id; // Use first company as default
    if (defaultCompanyId && confirm("Tem certeza que deseja aprovar este usuário?")) {
      approveSpecificUserMutation.mutate(userId);
    } else {
      toast({
        title: "Erro",
        description: "Nenhuma empresa disponível para aprovação.",
        variant: "destructive",
      });
    }
  };

  if (isLoadingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  if (isProfileError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-destructive">
          <AlertTriangle className="h-16 w-16 mx-auto mb-4" />
          <h2 className="text-xl font-bold">Erro ao carregar perfil</h2>
          <p className="mt-2">{profileError instanceof Error ? profileError.message : "Erro desconhecido"}</p>
          <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  // Sidebar Items Definition
  const sidebarItems = [
    { id: "perfil", title: "Perfil", icon: User, description: "Suas informações" },
    { id: "integracoes", title: "Integrações", icon: Zap, description: "Apps conectados" },
    { id: "seguranca", title: "Segurança", icon: Shield, description: "Senha e acesso" },
    { id: "notificacoes", title: "Notificações", icon: Bell, description: "Preferências de alerta" },
    { id: "sistema", title: "Sistema", icon: Database, description: "Configurações gerais" },
  ];

  if (isAdmin) {
    sidebarItems.push({ id: "usuarios", title: "Usuários", icon: Users, description: "Gestão de equipe" });
    sidebarItems.push({ id: "aprovacao", title: "Aprovação", icon: CheckCircle, description: "Novos cadastros" });
  }

  if (isSuperAdmin) {
    sidebarItems.push({ id: "visual-builder", title: "Visual Builder", icon: Paintbrush, description: "Editor de temas" });
    sidebarItems.push({ id: "fluxos", title: "Fluxos", icon: Zap, description: "LogicFlow" });
    sidebarItems.push({ id: "ia", title: "IA", icon: Bot, description: "Gerenciar Provedores e Prompts" });
  }


  return (
    <ModularLayout>
      <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
        {/* Internal Header Strip */}
        <div className="flex-shrink-0 px-4 pt-3 pb-0 border-b border-border bg-muted/40 backdrop-blur-sm relative min-h-[60px] flex items-end justify-center z-10">
              {/* Left: Back Button & Title */}
              <div className="absolute left-4 top-1/2 -translate-y-[calc(50%-1px)] flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8 hover:bg-muted/50"
                  onClick={() => navigate('/home')}
                  title="Voltar"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                
                <div className="h-8 w-px bg-border/50 hidden md:block" />
                
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-primary/10 rounded-lg">
                    <Settings className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex flex-col">
                    <h1 className="text-sm font-semibold text-foreground leading-none">Configurações</h1>
                    <span className="text-xs text-muted-foreground mt-0.5">Gerencie as preferências do sistema</span>
                  </div>
                </div>
              </div>

              {/* Center: Tabs or Title (Empty for Settings as it uses Sidebar) */}
              <div className="h-full flex items-center justify-center">
                 {/* Optional: Add active tab title here if desired */}
              </div>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar */}
          <aside className="w-64 border-r bg-muted/10 overflow-y-auto flex-shrink-0">
            <SettingsSidebar
              items={sidebarItems}
              activeItem={activeTab}
              onItemSelect={setActiveTab}
              className="p-4"
            />
          </aside>

          {/* Content */}
          <main className="flex-1 overflow-y-auto bg-background/50">
              <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 p-4 md:p-8">
                  {/* Error State for Profile Load */}
                  {!userProfile && !isLoadingProfile && (
                      <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 mb-6">
                        <div className="flex items-start gap-3">
                           <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                           <div>
                             <h3 className="text-sm font-medium text-yellow-800">Perfil não encontrado</h3>
                             <p className="text-sm text-yellow-700 mt-1">
                               Não foi possível carregar os dados do seu perfil. Tente recarregar a página.
                             </p>
                             <Button 
                               variant="outline" 
                               size="sm" 
                               className="mt-3 border-yellow-300 text-yellow-800 hover:bg-yellow-100"
                               onClick={() => window.location.reload()}
                             >
                               Recarregar
                             </Button>
                           </div>
                        </div>
                      </div>
                  )}

                  {activeTab === "perfil" && (
                       <Card className="border-none shadow-sm">
                       <CardHeader>
                         <CardTitle className="flex items-center gap-2 text-xl">
                           <User className="w-5 h-5 text-primary" />
                         Informações Pessoais
                       </CardTitle>
                       <CardDescription>
                         Atualize suas informações de perfil e contato
                       </CardDescription>
                     </CardHeader>
                     <CardContent>
                       <form onSubmit={handleSubmitUser(onSubmitUser)} className="space-y-6">
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                           <div className="space-y-2">
                             <Label htmlFor="name">Nome Completo</Label>
                             <Input
                               id="name"
                               {...registerUser("name", { required: true })}
                               placeholder="Seu nome completo"
                             />
                           </div>
         
                           <div className="space-y-2">
                             <Label htmlFor="email">E-mail</Label>
                             <Input
                               id="email"
                               type="email"
                               {...registerUser("email", { required: true })}
                               placeholder="seu@email.com"
                             />
                           </div>
         
                           <div className="space-y-2">
                             <Label htmlFor="role">Função</Label>
                             <Input
                               id="role"
                               {...registerUser("role")}
                               disabled
                               className="bg-muted"
                               placeholder="Sua função no sistema"
                             />
                           </div>
                         </div>
         
                         <Separator />
         
                         <div className="flex justify-end">
                           <Button 
                             type="submit" 
                             disabled={updateUserMutation.isPending}
                             className="flex items-center gap-2"
                           >
                             <Save className="w-4 h-4" />
                             {updateUserMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                           </Button>
                         </div>
                       </form>
                     </CardContent>
                   </Card>
                )}

                {activeTab === "integracoes" && (
                    <div className="space-y-6">
                       <div>
                         <h3 className="text-lg font-semibold mb-2">Integrações de Marketing</h3>
                         <p className="text-muted-foreground mb-6">
                           Conecte suas plataformas de anúncios para visualizar métricas em tempo real
                         </p>
                       </div>
                       
                       <div className="grid grid-cols-1 gap-4">
                           <MetaAdsIntegration
                             isConnected={metaAdsConnected}
                             onConnect={handleMetaAdsConnect}
                             onDisconnect={handleMetaAdsDisconnect}
                           />
                           
                           <GoogleAdsIntegration
                             isConnected={googleAdsConnected}
                             onConnect={handleGoogleAdsConnect}
                             onDisconnect={handleGoogleAdsDisconnect}
                           />
                       </div>
                     </div>
                )}

                {activeTab === "seguranca" && (
                     <div className="space-y-6">
                       <div>
                         <h3 className="text-lg font-medium">Segurança e Acesso</h3>
                         <p className="text-sm text-muted-foreground">
                           Gerencie suas credenciais e monitore atividades suspeitas.
                         </p>
                       </div>
                       <Separator />
                       <Card>
                         <CardContent className="space-y-6 p-6">
                           <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <h4 className="text-base font-medium">Senha de Acesso</h4>
                                <p className="text-sm text-muted-foreground">Recomendamos alterar sua senha a cada 90 dias.</p>
                              </div>
                              <Button variant="outline">Alterar Senha</Button>
                           </div>
                           <Separator />
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <h4 className="text-base font-medium">Sessões Ativas</h4>
                                <p className="text-sm text-muted-foreground">Gerencie os dispositivos conectados à sua conta.</p>
                              </div>
                              <Button variant="outline">Ver Dispositivos</Button>
                           </div>
                         </CardContent>
                       </Card>
                     </div>
                )}

                {activeTab === "notificacoes" && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium">Preferências de Notificação</h3>
                        <p className="text-sm text-muted-foreground">
                          Escolha como e quando você deseja ser notificado.
                        </p>
                      </div>
                      <Separator />
                      <Card>
                        <CardContent className="space-y-6 p-6">
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label className="text-base">Notificações por E-mail</Label>
                                <p className="text-sm text-muted-foreground">
                                  Receba resumos e alertas importantes diretamente no seu e-mail
                                </p>
                              </div>
                              <Switch defaultChecked />
                            </div>
                            <Separator />
            
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label className="text-base">Notificações Push</Label>
                                <p className="text-sm text-muted-foreground">
                                  Alertas em tempo real no navegador durante o uso do sistema
                                </p>
                              </div>
                              <Switch defaultChecked />
                            </div>
                            <Separator />
            
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label className="text-base">Alertas de Estoque</Label>
                                <p className="text-sm text-muted-foreground">
                                  Notificar quando produtos atingirem o nível mínimo de estoque
                                </p>
                              </div>
                              <Switch defaultChecked />
                            </div>
                            <Separator />
            
                            <div className="flex items-center justify-between">
                              <div className="space-y-0.5">
                                <Label className="text-base">Atualizações de Pedidos</Label>
                                <p className="text-sm text-muted-foreground">
                                  Mudanças de status em pedidos e orçamentos
                                </p>
                              </div>
                              <Switch defaultChecked />
                            </div>
                        </CardContent>
                      </Card>
                    </div>
                )}

                {activeTab === "sistema" && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-lg font-medium">Preferências do Sistema</h3>
                        <p className="text-sm text-muted-foreground">
                          Personalize a aparência e comportamento da plataforma.
                        </p>
                      </div>
                      <Separator />

                    {isAdmin && (
                      <div className="mb-6">
                        <BusinessTypeSelector />
                      </div>
                    )}
                    
                    {isAdmin && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Ambiente de Negócio</CardTitle>
                          <CardDescription>
                             Selecione qual sistema empresarial você está gerenciando.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                            <div className="space-y-1">
                              <p className="text-sm font-medium">Sistema Atual</p>
                              <p className="text-lg font-semibold text-primary">
                                {availableCompanies?.find(c => c.id === activeCompanyId)?.name || 'Nenhum sistema selecionado'}
                              </p>
                            </div>
                            <Button 
                              onClick={() => setSystemSelectorOpen(true)}
                              variant="outline"
                              className="flex items-center gap-2"
                            >
                              <Settings className="w-4 h-4" />
                              Alterar Sistema
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}
          
                    <Card>
                      <CardContent className="p-6">
                        <form onSubmit={handleSubmitSystem(onSubmitSystem)} className="space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                              <Label>Tema</Label>
                              <Controller
                                name="theme"
                                control={systemControl}
                                render={({ field }) => (
                                  <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger className="bg-muted/30">
                                      <SelectValue placeholder="Selecione o tema" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="light">Claro</SelectItem>
                                      <SelectItem value="dark">Escuro</SelectItem>
                                      <SelectItem value="system">Sistema</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </div>
          
                            <div className="space-y-2">
                              <Label>Idioma</Label>
                              <Controller
                                name="language"
                                control={systemControl}
                                render={({ field }) => (
                                  <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger className="bg-muted/30">
                                      <SelectValue placeholder="Selecione o idioma" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="pt-br">Português (Brasil)</SelectItem>
                                      <SelectItem value="en-us">English (US)</SelectItem>
                                      <SelectItem value="es-es">Español</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </div>
          
                            <div className="space-y-2">
                              <Label>Fuso Horário</Label>
                              <Controller
                                name="timezone"
                                control={systemControl}
                                render={({ field }) => (
                                  <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger className="bg-muted/30">
                                      <SelectValue placeholder="Selecione o fuso horário" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="america/sao_paulo">América/São Paulo</SelectItem>
                                      <SelectItem value="america/new_york">América/Nova York</SelectItem>
                                      <SelectItem value="europe/london">Europa/Londres</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </div>
                          </div>
          
                          <Separator />
          
                          {isSuperAdmin && (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <div className="space-y-0.5">
                                  <Label className="text-base">Visualização do Menu Lateral</Label>
                                  <p className="text-sm text-muted-foreground">
                                    Ativar ou desativar a visualização global do menu lateral de navegação.
                                  </p>
                                </div>
                                <Controller
                                  name="showSidebar"
                                  control={systemControl}
                                  render={({ field }) => (
                                    <Switch
                                      checked={field.value}
                                      onCheckedChange={(checked) => {
                                        field.onChange(checked);
                                        setSidebarVisible(checked);
                                        toast({
                                          title: "Configuração atualizada",
                                          description: `Menu lateral ${checked ? 'ativado' : 'desativado'} com sucesso.`,
                                        });
                                      }}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                          )}

                          <Separator className="my-6" />

                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label className="text-base font-medium">Status de Conexão do Backend</Label>
                              <p className="text-sm text-muted-foreground">
                                Exibir indicador visual de conexão com a API no rodapé.
                              </p>
                            </div>
                            <Controller
                              name="showBackendHealth"
                              control={systemControl}
                              render={({ field }) => (
                                <Switch 
                                  checked={field.value} 
                                  onCheckedChange={(checked) => {
                                     field.onChange(checked);
                                     setBackendHealthVisible(checked);
                                     toast({
                                       title: "Configuração atualizada",
                                       description: `Indicador de conexão ${checked ? 'ativado' : 'desativado'} com sucesso.`,
                                     });
                                  }}
                                />
                              )}
                            />
                          </div>

                          <Separator className="my-6" />

                          <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                              <Label className="text-base font-medium">Recurso de Personificação (Impersonate)</Label>
                              <p className="text-sm text-muted-foreground">
                                Habilitar interface de simulação de usuários e cargos para administradores.
                              </p>
                            </div>
                            <Controller
                              name="showImpersonation"
                              control={systemControl}
                              render={({ field }) => (
                                <Switch 
                                  checked={field.value} 
                                  onCheckedChange={(checked) => {
                                     field.onChange(checked);
                                     setImpersonationEnabled(checked);
                                     toast({
                                       title: "Configuração atualizada",
                                       description: `Recurso de impersonar ${checked ? 'ativado' : 'desativado'} com sucesso.`,
                                     });
                                  }}
                                />
                              )}
                            />
                          </div>
          
                          <div className="flex justify-end pt-4">
                            <Button 
                              type="submit" 
                              disabled={updateSystemMutation.isPending}
                              className="flex items-center gap-2"
                            >
                              <Save className="w-4 h-4" />
                              {updateSystemMutation.isPending ? "Salvando..." : "Salvar Preferências"}
                            </Button>
                          </div>
                        </form>
                      </CardContent>
                    </Card>
                  </div>
                )}

            {/* Admin Modules */}
            {isAdmin && activeTab === "usuarios" && (
                 <div className="space-y-6">
                   <div>
                     <h3 className="text-lg font-medium">Gestão de Usuários</h3>
                     <p className="text-sm text-muted-foreground">
                       Administre os acessos e permissões dos colaboradores.
                     </p>
                   </div>
                   <Separator />
                   <Card className="overflow-hidden">
                     <CardContent className="p-0">
                                               {isSuperAdmin && (
                          <div className="bg-muted/30 p-4 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div>
                              <h4 className="font-semibold text-foreground">Gestão Global Disponível</h4>
                              <p className="text-sm text-muted-foreground">Você tem permissão para gerenciar usuários de todas as empresas no painel global.</p>
                            </div>
                            <Button variant="outline" onClick={() => navigate('/configuracoes/usuarios')} className="whitespace-nowrap">
                              <Database className="w-4 h-4 mr-2" />
                              Ir para Gestão Global
                            </Button>
                          </div>
                        )}
                        
                        {(() => {
                          const currentCompanyId = activeCompanyId;
                          const currentCompanyUsers = allUsers?.filter(u => u.companyIds?.includes(currentCompanyId)) || [];
                          const currentCompany = availableCompanies?.find(c => c.id === currentCompanyId);
                          
                          if (!currentCompanyId || currentCompanyUsers.length === 0) {
                             return <div className="p-6 text-center text-muted-foreground">Nenhum usuário encontrado para a empresa atual.</div>;
                          }
                          
                          return (
                            <div className="border-b border-border last:border-0">
                              <div className="bg-muted/30 p-3 px-6 border-b border-border flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Users className="w-4 h-4 text-muted-foreground" />
                                  <h4 className="font-semibold text-foreground">Equipe {currentCompany?.name} <span className="text-muted-foreground font-normal text-sm ml-1">({currentCompany?.code})</span></h4>
                                </div>
                                <Badge variant="secondary" className="bg-background/50 border-border text-foreground">{currentCompanyUsers.length} {currentCompanyUsers.length === 1 ? 'membro' : 'membros'}</Badge>
                              </div>
                              <Table>
                                <TableHeader className="bg-muted/10">
                                  <TableRow className="hover:bg-transparent border-border">
                                    <TableHead className="pl-6 w-[250px] text-muted-foreground">Nome</TableHead>
                                    <TableHead className="text-muted-foreground">E-mail</TableHead>
                                    <TableHead className="text-muted-foreground">Perfil</TableHead>
                                    <TableHead className="text-muted-foreground">Status</TableHead>
                                    <TableHead className="text-muted-foreground">Criado em</TableHead>
                                    <TableHead className="text-right pr-6 text-muted-foreground">Ações</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {currentCompanyUsers.map((user) => (
                                    <TableRow key={user.id} className="border-border hover:bg-muted/20">
                                      <TableCell className="font-medium pl-6 text-foreground">{getProfileDisplayName(user) || 'Sem nome'}</TableCell>
                                      <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                      <TableCell>
                                        <Badge variant="outline" className="border-border bg-background text-foreground">
                                          {getRoleMetadata(mapLegacyRoleToOfficial(user.role))?.label || user.role}
                                        </Badge>
                                      </TableCell>
                                      <TableCell>
                                        <Badge 
                                          variant={
                                            user.status === 'approved' ? 'default' : 
                                            user.status === 'pending' ? 'secondary' : 'destructive'
                                          }
                                          className={user.status === 'approved' ? 'bg-primary/90 text-primary-foreground' : ''}
                                        >
                                          {user.status === 'approved' ? 'Aprovado' : 
                                           user.status === 'pending' ? 'Pendente' : 'Congelado'}
                                        </Badge>
                                      </TableCell>
                                      <TableCell className="text-muted-foreground">
                                        {new Date(user.created_at).toLocaleDateString('pt-BR')}
                                      </TableCell>
                                      <TableCell className="text-right pr-6">
                                        <DropdownMenu>
                                          <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted">
                                              <span className="sr-only">Abrir menu</span>
                                              <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                                            </Button>
                                          </DropdownMenuTrigger>
                                          <DropdownMenuContent align="end" className="bg-popover border-border">
                                            {user.status === 'pending' && (
                                              <>
                                                <DropdownMenuItem 
                                                  onClick={() => handleApproveUser(user.user_id)}
                                                  className="cursor-pointer text-green-600 dark:text-green-400 focus:bg-green-100 dark:focus:bg-green-900/30 focus:text-green-700 dark:focus:text-green-300"
                                                >
                                                  <CheckCircle className="mr-2 h-4 w-4" />
                                                  Aprovar
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="bg-border" />
                                              </>
                                            )}
                                             <DropdownMenuItem 
                                               onClick={() => handleEditUser(user.user_id, user.role, currentCompanyId, user)}
                                               className="cursor-pointer focus:bg-muted"
                                             >
                                              <Edit className="mr-2 h-4 w-4" />
                                              Editar Perfil
                                            </DropdownMenuItem>
                                            <DropdownMenuItem 
                                              onClick={() => handleToggleUserStatus(user.user_id, user.status)}
                                              className="cursor-pointer focus:bg-muted"
                                            >
                                              <Lock className="mr-2 h-4 w-4" />
                                              {user.status === 'approved' ? 'Congelar' : 'Descongelar'}
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator className="bg-border" />
                                            <DropdownMenuItem 
                                              onClick={() => handleDeleteUser(user.user_id)}
                                              className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
                                            >
                                              <Trash2 className="mr-2 h-4 w-4" />
                                              Excluir
                                            </DropdownMenuItem>
                                          </DropdownMenuContent>
                                        </DropdownMenu>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          );
                        })()}

                      </CardContent>
                   </Card>
   
                   {/* Edit User Dialog */}
                   <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
                     <DialogContent className="sm:max-w-[425px]">
                       <DialogHeader>
                         <DialogTitle>Editar Perfil do Usuário</DialogTitle>
                         <DialogDescription>
                           Altere o perfil/função do usuário no sistema.
                         </DialogDescription>
                       </DialogHeader>
                         <div className="grid gap-4 py-4">
                           <div className="grid grid-cols-2 gap-3">
                             <div className="space-y-2">
                               <Label htmlFor="first-name-input">Nome</Label>
                               <Input
                                 id="first-name-input"
                                 value={selectedUserFirstName}
                                 onChange={(e) => setSelectedUserFirstName(e.target.value)}
                                 placeholder="Nome"
                               />
                             </div>
                             <div className="space-y-2">
                               <Label htmlFor="last-name-input">Sobrenome</Label>
                               <Input
                                 id="last-name-input"
                                 value={selectedUserLastName}
                                 onChange={(e) => setSelectedUserLastName(e.target.value)}
                                 placeholder="Sobrenome"
                               />
                             </div>
                           </div>
                           <div className="space-y-2">
                             <Label htmlFor="role-select">Perfil/Função</Label>
                            <Select value={selectedUserRole} onValueChange={setSelectedUserRole}>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o perfil" />
                              </SelectTrigger>
                   <SelectContent>
                     {OFFICIAL_ROLES_ARRAY.map((role) => {
                       // Superadmin só pode ser atribuído pelo dono real do sistema
                       if (role.key === 'superadmin' && userProfile?.email !== 'gutorazevedo@gmail.com') {
                         return null;
                       }
                       // Admin de empresa (não superadmin/admin_grupo) não pode promover a admin_grupo nem superadmin
                       if (isCompanyAdmin && (role.key === 'superadmin' || role.key === 'admin_grupo')) {
                         return null;
                       }

                       return (
                         <SelectItem key={role.key} value={role.key} className="cursor-pointer">
                           <div className="flex flex-col">
                             <span className="font-medium">{role.label}</span>
                             <span className="text-xs text-muted-foreground">{role.description}</span>
                           </div>
                         </SelectItem>
                       );
                     })}
                   </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                              Perfis legados. Migrados automaticamente para roles core no banco de dados.
                            </p>
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="company-select">Empresas Vinculadas</Label>
                            <div className="space-y-3 max-h-[200px] overflow-y-auto border p-4 rounded-md bg-muted/30">
                              {availableCompanies?.map((company) => (
                                <div key={company.id} className="flex items-center space-x-2">
                                  <Checkbox 
                                    id={`company-${company.id}`} 
                                    checked={selectedUserCompanies.includes(company.id)}
                                    onCheckedChange={(checked) => {
                                      if (checked) {
                                        setSelectedUserCompanies(prev => [...prev, company.id]);
                                      } else {
                                        setSelectedUserCompanies(prev => prev.filter(id => id !== company.id));
                                      }
                                    }}
                                  />
                                  <Label htmlFor={`company-${company.id}`} className="font-normal cursor-pointer text-sm">
                                    {company.name} ({company.code})
                                  </Label>
                                </div>
                              ))}
                              {availableCompanies?.length === 0 && (
                                <p className="text-sm text-muted-foreground text-center py-2">Nenhuma empresa encontrada.</p>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Gerentes e Admins só terão acesso às empresas marcadas acima.
                            </p>
                          </div>
                        </div>
                       <DialogFooter>
                         <Button variant="outline" onClick={() => setEditUserDialogOpen(false)}>
                           Cancelar
                         </Button>
                         <Button 
                           onClick={handleUpdateUserRole}
                           disabled={updateUserRoleMutation.isPending}
                         >
                           {updateUserRoleMutation.isPending ? "Salvando..." : "Salvar"}
                         </Button>
                       </DialogFooter>
                     </DialogContent>
                   </Dialog>
                 </div>
            )}

            {isAdmin && activeTab === 'aprovacao' && (
                <div className="space-y-6">
                  <div>
                     <h3 className="text-lg font-medium">Aprovação de Cadastros</h3>
                     <p className="text-sm text-muted-foreground">
                        Novos usuários aguardando liberação de acesso.
                     </p>
                  </div>
                  <Separator />
                  <Card>
                    <CardContent className="space-y-6 p-6">
                      <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium">Aprovação de Usuários</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Aprove novos cadastros e defina se o usuário pertence à Barão Madeiras ou Barão Móveis.
                      </p>
                      
                       {allUsers?.filter(user => user.status === 'pending').length === 0 ? (
                         <p className="text-muted-foreground text-center py-8 border rounded-lg border-dashed">
                           Não há usuários pendentes para aprovação.
                         </p>
                       ) : (
                         <div className="space-y-3">
                           {allUsers?.filter(user => user.status === 'pending').map((user) => (
                             <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                               <div className="flex-1">
                                 <h4 className="font-medium">{getProfileDisplayName(user) || 'Sem nome'}</h4>
                                 <p className="text-sm text-muted-foreground">{user.email}</p>
                                 <p className="text-xs text-muted-foreground">Função: {user.role}</p>
                               </div>
                               <div className="flex items-center gap-2">
                                 <Dialog>
                                   <DialogTrigger asChild>
                                     <Button 
                                       size="sm" 
                                       className="flex items-center gap-2"
                                       onClick={() => setSelectedUserId(user.user_id)}
                                     >
                                       <CheckCircle className="w-4 h-4" />
                                       Aprovar
                                     </Button>
                                   </DialogTrigger>
                                   <DialogContent className="sm:max-w-[500px]">
                                     <DialogHeader>
                                       <DialogTitle>Aprovação de Cadastro</DialogTitle>
                                       <DialogDescription>
                                         Revise as informações do usuário e selecione a empresa correspondente.
                                       </DialogDescription>
                                     </DialogHeader>
                                     <div className="grid gap-6 py-4">
                                       <div className="space-y-4">
                                         <h4 className="text-sm font-medium text-foreground">Informações do Perfil</h4>
                                         <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                                           <div className="grid grid-cols-2 gap-4">
                                             <div>
                                               <Label className="text-xs text-muted-foreground">Nome</Label>
                                               <p className="text-sm font-medium">{getProfileDisplayName(user) || 'Sem nome'}</p>
                                             </div>
                                             <div>
                                               <Label className="text-xs text-muted-foreground">E-mail</Label>
                                               <p className="text-sm font-medium">{user.email || 'N/A'}</p>
                                             </div>
                                             <div>
                                               <Label className="text-xs text-muted-foreground">Função</Label>
                                               <p className="text-sm font-medium">{user.role || 'N/A'}</p>
                                             </div>
                                             <div>
                                               <Label className="text-xs text-muted-foreground">Status</Label>
                                               <p className="text-sm font-medium">{user.status || 'N/A'}</p>
                                             </div>
                                           </div>
                                         </div>
                                       </div>
 
                                       <Separator />
 
                                        {/* Company Selection */}
                                        <div className="space-y-2">
                                          <Label htmlFor="company-select">Aprovar para Empresa</Label>
                                          <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                                            <SelectTrigger>
                                              <SelectValue placeholder="Selecione a empresa" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {availableCompanies && availableCompanies.length > 0 ? (
                                                availableCompanies.map((company) => (
                                                  <SelectItem key={company.id} value={company.id}>
                                                    {company.name}
                                                  </SelectItem>
                                                ))
                                              ) : (
                                                <SelectItem value="loading" disabled>
                                                  Carregando empresas...
                                                </SelectItem>
                                              )}
                                            </SelectContent>
                                          </Select>
                                        </div>
                                     </div>
                                     <DialogFooter>
                                       <Button variant="outline" onClick={() => {
                                         setSelectedCompany("");
                                         setSelectedUserId("");
                                       }}>
                                         Cancelar
                                       </Button>
                                        <Button 
                                          onClick={() => handleApprovalForUser(user.user_id)}
                                          disabled={approveUserMutation.isPending || !selectedCompany || !availableCompanies || availableCompanies.length === 0}
                                          className="flex items-center gap-2"
                                        >
                                         <CheckCircle className="w-4 h-4" />
                                         {approveUserMutation.isPending ? "Aprovando..." : "Aprovar"}
                                       </Button>
                                     </DialogFooter>
                                   </DialogContent>
                                 </Dialog>
                               </div>
                             </div>
                           ))}
                         </div>
                       )}
                    </div>
                  </div>
                 </CardContent>
                </Card>
                </div>
            )}

            {isSuperAdmin && activeTab === "visual-builder" && (
                <div className="space-y-6">
                    <div className="flex flex-col space-y-4">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Visual Builder Hub</h2>
                            <p className="text-muted-foreground">Manage your site's global design, templates, and permissions from one place.</p>
                        </div>
                        
                        <Tabs defaultValue="theme-builder" className="w-full">
                            <div className="border-b mb-6">
                               <TabsList className="bg-transparent p-0 h-auto space-x-6">
                                   <TabsTrigger 
                                       value="theme-builder" 
                                       className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none px-0 py-3 font-medium"
                                   >
                                       Theme Builder
                                   </TabsTrigger>
                                   <TabsTrigger 
                                       value="theme-options" 
                                       className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none px-0 py-3 font-medium"
                                   >
                                       Theme Options
                                   </TabsTrigger>
                                   <TabsTrigger 
                                       value="role-editor" 
                                       className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none px-0 py-3 font-medium"
                                   >
                                       Role Editor
                                   </TabsTrigger>
                                   <TabsTrigger 
                                       value="system-status" 
                                       className="bg-transparent data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-blue-500 rounded-none px-0 py-3 font-medium"
                                   >
                                       System Status
                                   </TabsTrigger>
                               </TabsList>
                            </div>

                            <TabsContent value="theme-builder" className="mt-0">
                                <ThemeBuilder />
                            </TabsContent>

                            <TabsContent value="theme-options" className="mt-0">
                                <ThemeCustomizer />
                            </TabsContent>

                            <TabsContent value="role-editor" className="mt-0">
                                <RoleManager />
                            </TabsContent>

                             <TabsContent value="system-status" className="mt-0">
                                <SystemAssistant />
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            )}

            {isSuperAdmin && activeTab === "fluxos" && (
                 <div className="space-y-6">
                   <LogicBuilderPage />
                 </div>
            )}

            {isSuperAdmin && activeTab === "ia" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium">Gerenciamento de Inteligência Artificial</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure chaves de API, modelos e instruções personalizadas para os agentes do sistema.
                  </p>
                </div>
                <Separator />
                <Card className="border-primary/20 bg-primary/5">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bot className="w-5 h-5 text-primary" />
                      Painel Central de IA
                    </CardTitle>
                    <CardDescription>
                      O gerenciamento avançado foi movido para um módulo especializado.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Para garantir a segurança das chaves de API e permitir a configuração detalhada de comandos (prompts), utilize o novo Painel de Gerenciamento.
                    </p>
                    <Button 
                      onClick={() => navigate('/configuracoes/ia')}
                      className="flex items-center gap-2"
                    >
                      <Database className="w-4 h-4" />
                      Acessar Gerenciador de IA
                    </Button>
                  </CardContent>
                </Card>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="opacity-60 grayscale cursor-not-allowed">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Logs de Consumo</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-muted-foreground">Em breve: Relatórios de uso de tokens e custo por empresa.</p>
                    </CardContent>
                  </Card>
                  <Card className="opacity-60 grayscale cursor-not-allowed">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Limites por Equipe</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs text-muted-foreground">Em breve: Controle de teto de gastos por departamento.</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
            </div>
          </main>
        </div>
      </div>

       <Dialog open={systemSelectorOpen} onOpenChange={setSystemSelectorOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Alterar Sistema</DialogTitle>
            <DialogDescription>
              Selecione outro sistema para gerenciar
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
             <BusinessTypeSelector />
          </div>
          <DialogFooter>
             <Button onClick={() => setSystemSelectorOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ModularLayout>
  );
};

export default Configuracoes;
