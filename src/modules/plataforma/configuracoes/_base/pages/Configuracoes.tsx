import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { useTheme } from "next-themes";
import { useSidebarPreference } from "@/core/hooks/useSidebarPreference";
import { useIsSuperAdmin } from "@/core/modules/users/hooks/useUserPermissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Switch } from "@/core/ui/library/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Separator } from "@/core/ui/library/separator";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { 
  Settings, 
  User, 
  Zap, 
  Shield, 
  Bell, 
  Database,
  Save,
  ArrowLeft,
  CheckCircle,
  Users,
  Edit,
  Trash2,
  Lock,
  MoreHorizontal,
  Paintbrush
} from "lucide-react";
import { mapAnyRoleToCoreRole } from "@/core/modules/users/adapters/roleAdapter";
import { OFFICIAL_ROLES_ARRAY, getRoleMetadata } from "@/core/modules/users/types/officialRoles";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/core/ui/library/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Badge } from "@/core/ui/library/badge";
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
}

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
  const [selectedUserCompany, setSelectedUserCompany] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const { theme, setTheme } = useTheme();
  const { isSidebarVisible, setSidebarVisible } = useSidebarPreference();
  const isSuperAdmin = useIsSuperAdmin();
  
  console.log('[Configuracoes] Render. isSuperAdmin:', isSuperAdmin);

  const { register: registerUser, handleSubmit: handleSubmitUser, setValue: setUserValue } = useForm<UserSettings>();
  const { register: registerCompany, handleSubmit: handleSubmitCompany, setValue: setCompanyValue } = useForm<CompanySettings>();
  const { register: registerSystem, handleSubmit: handleSubmitSystem, setValue: setSystemValue, control: systemControl } = useForm<SystemSettings>({
    defaultValues: {
      theme: theme || 'system',
      language: 'pt-br',
      timezone: 'america/sao_paulo',
      showSidebar: isSidebarVisible ?? false
    }
  });

  // Fetch user profile
  const { data: userProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user?.id) {
        throw new Error('User not authenticated');
      }
      
      const { data: profile, error } = await supabase
        .schema('core')
        .from('core_profiles')
        .select('*')
        .eq('user_id', user.user.id)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        throw error;
      }

      if (profile) {
        setUserValue('name', profile.name);
        setUserValue('email', profile.email);
        setUserValue('role', profile.role);
      }

      return profile;
    },
    retry: 3,
    retryDelay: 1000
  });

  // Check if user is admin - moved before other queries to avoid conditional hooks
  const isGroupAdmin = userProfile?.role === 'admin_grupo';
  const isAdmin = isSuperAdmin || isGroupAdmin;

  // Fetch all users (admin only) - sempre executado, mas enabled baseado em isAdmin
  const { data: allUsers, refetch: refetchUsers } = useQuery({
    queryKey: ['all-users', userProfile?.company_id, userProfile?.role],
    queryFn: async () => {
      let query = supabase
        .schema('core')
        .from('core_profiles')
        .select('*');

      // Se for admin do grupo (não superadmin), filtrar apenas usuários da mesma empresa
      if (isGroupAdmin && !isSuperAdmin && userProfile?.hub_company_id) {
        query = query.eq('hub_company_id', userProfile.hub_company_id);
      }

      const { data: users, error } = await query.order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching users:', error);
        throw error;
      }
      
      console.log('[AllUsers] Usuários carregados:', users?.map(u => ({ email: u.email, role: u.role })));
      
      return users || [];
    },
    enabled: isAdmin && !!userProfile,
    staleTime: 0, // Força recarregamento dos dados
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  // Fetch companies - sempre executado, mas enabled baseado em isAdmin
  const { data: companies } = useQuery({
    queryKey: ['companies', userProfile?.company_id, userProfile?.role],
    queryFn: async () => {
      let query = supabase.schema('core').from('core_companies').select('*, name:trade_name');
      
      // Se for admin do grupo (não superadmin), mostrar apenas a empresa do usuário
      if (isGroupAdmin && !isSuperAdmin && userProfile?.company_id) {
        query = query.eq('id', userProfile.company_id);
      }
      
      const { data } = await query.order('name');
      return data || [];
    },
    enabled: isAdmin && !!userProfile
  });

  // Ensure redirect happens without breaking hooks order
  // Do not early-return before hooks; navigate via effect instead
  useEffect(() => {
    if (!isLoadingProfile && !userProfile) {
      navigate('/auth');
    }
  }, [isLoadingProfile, userProfile, navigate]);

  const updateUserMutation = useMutation({
    mutationFn: async (data: UserSettings) => {
      const { data: user } = await supabase.auth.getUser();
      const { error } = await supabase
        .schema('core')
        .from('core_profiles')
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
    mutationFn: async ({ userId, role, companyId }: { userId: string; role: any; companyId?: string }) => {
      // Mapear role (oficial ou legado) para core role do banco antes de salvar
      const mappedRole = mapAnyRoleToCoreRole(role);
      
      console.log('[UpdateRole] Mapeando role:', { original: role, mapped: mappedRole });
      
      // Atualizar role na tabela core_profiles
      const { error: roleError } = await supabase
        .schema('core')
        .from('core_profiles')
        .update({ role: mappedRole })
        .eq('user_id', userId);

      if (roleError) {
        console.error('[UpdateRole] Erro ao atualizar role:', roleError);
        throw roleError;
      }
      
      console.log('[UpdateRole] Role atualizado com sucesso');

      // Se companyId foi fornecido, atualizar associação de empresa
      if (companyId) {
        // Verificar se já existe associação
        const { data: existingAssoc } = await supabase
          .schema('core')
          .from('core_user_companies')
          .select('*')
          .eq('user_id', userId)
          .eq('company_id', companyId)
          .maybeSingle();

        if (!existingAssoc) {
          // Remover outras associações como padrão
          await supabase
            .schema('core')
            .from('core_user_companies')
            .update({ is_default: false })
            .eq('user_id', userId);

          // Criar nova associação padrão
          const { error: companyError } = await supabase
            .schema('core')
            .from('core_user_companies')
            .insert({
              user_id: userId,
              company_id: companyId,
              is_default: true
            });

          if (companyError) throw companyError;
        } else {
          // Atualizar para ser a padrão
          await supabase
            .schema('core')
            .from('core_user_companies')
            .update({ is_default: false })
            .eq('user_id', userId);

          const { error: companyError } = await supabase
            .schema('core')
            .from('core_user_companies')
            .update({ is_default: true })
            .eq('user_id', userId)
            .eq('company_id', companyId);

          if (companyError) throw companyError;
        }
      }
    },
    onSuccess: async () => {
      console.log('[UpdateRole] Invalidando queries e fechando dialog');
      
      // Invalidar todas as variações da query all-users
      await queryClient.invalidateQueries({ queryKey: ['all-users'] });
      
      // Forçar refetch imediato e aguardar
      await refetchUsers();
      
      console.log('[UpdateRole] Queries atualizadas, usuários após refetch:', allUsers?.map(u => ({ email: u.email, role: u.role })));
      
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

      if (error) throw error;
      if (data.error) throw new Error(data.error);
      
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
        .schema('core')
        .from('core_profiles')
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
      // Apply theme immediately
      if (data.theme) {
        setTheme(data.theme);
      }

      // Apply sidebar visibility immediately
      if (typeof data.showSidebar === 'boolean') {
        setSidebarVisible(data.showSidebar);
      }
      
      // Store other settings in localStorage
      const { theme: _, showSidebar: __, ...otherSettings } = data;
      localStorage.setItem('systemSettings', JSON.stringify(otherSettings));
      
      // Simulate API call delay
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
      
      // Atualizar status do perfil
      const { error: profileError } = await supabase
        .schema('core')
        .from('core_profiles')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: user.user?.id
        })
        .eq('user_id', userId);

      if (profileError) throw profileError;

      // Criar associação com empresa
      const { error: companyError } = await supabase
        .from('core_user_companies')
        .insert({
          user_id: userId,
          company_id: companyId,
          is_default: true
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
        .schema('core')
        .from('core_profiles')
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

  const handleApproval = () => {
    if (!selectedCompany || !userProfile?.user_id) {
      toast({
        title: "Seleção obrigatória",
        description: "Selecione uma empresa antes de aprovar o cadastro.",
        variant: "destructive",
      });
      return;
    }
    
    // selectedCompany agora já é o ID da empresa
    approveUserMutation.mutate({ userId: userProfile.user_id, companyId: selectedCompany });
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
    
    // selectedCompany agora já é o ID da empresa
    approveUserMutation.mutate({ userId, companyId: selectedCompany });
  };

  const handleMetaAdsConnect = async (accessToken: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .schema('core')
        .from('core_profiles')
        .select('hub_company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_ads_integrations')
        .upsert([{
          company_id: profile?.hub_company_id,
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
    } catch (error: any) {
      toast({
        title: "Erro ao conectar Meta Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleMetaAdsDisconnect = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .schema('core')
        .from('core_profiles')
        .select('hub_company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_ads_integrations')
        .update({ is_active: false })
        .eq('hub_company_id', profile?.hub_company_id)
        .eq('platform', 'meta');

      if (error) throw error;
      
      setMetaAdsConnected(false);
      toast({
        title: "Meta Ads desconectado",
        description: "Integração foi desabilitada.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao desconectar Meta Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGoogleAdsConnect = async (clientId: string, clientSecret: string) => {
    try {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .schema('core')
        .from('core_profiles')
        .select('hub_company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_ads_integrations')
        .upsert([{
          company_id: profile?.hub_company_id,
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
    } catch (error: any) {
      toast({
        title: "Erro ao conectar Google Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleGoogleAdsDisconnect = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .schema('core')
        .from('core_profiles')
        .select('hub_company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('marketing_ads_integrations')
        .update({ is_active: false })
        .eq('hub_company_id', profile?.hub_company_id)
        .eq('platform', 'google');

      if (error) throw error;
      
      setGoogleAdsConnected(false);
      toast({
        title: "Google Ads desconectado",
        description: "Integração foi desabilitada.",
      });
    } catch (error: any) {
      toast({
        title: "Erro ao desconectar Google Ads",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditUser = (userId: string, currentRole: string, currentCompanyId?: string) => {
    setSelectedUserId(userId);
    setSelectedUserRole(currentRole);
    setSelectedUserCompany(currentCompanyId || "none");
    setEditUserDialogOpen(true);
  };

  const handleUpdateUserRole = () => {
    if (!selectedUserId || !selectedUserRole) return;
    updateUserRoleMutation.mutate({
      userId: selectedUserId,
      role: selectedUserRole,
      companyId: selectedUserCompany === "none" ? null : selectedUserCompany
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
    const defaultCompanyId = companies?.[0]?.id; // Use first company as default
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

  const getUserRoleLabel = (role: string) => {
    const roleLabels: Record<string, string> = {
      // Core roles (roles do banco após mapeamento)
      'superadmin': 'Super Admin',
      'admin': 'Administrador',
      'supervisor': 'Supervisor',
      'marketing': 'Marketing',
      'vendedor': 'Vendedor',
      'parceiro': 'Parceiro',
      'indicador': 'Indicador',
      
      // Legacy roles (para compatibilidade)
      'admin_grupo': 'Admin do Grupo',
      'gerente_geral': 'Gerente Geral',
      'gerente_rh': 'Gerente de RH',
      'gerente_comercial': 'Gerente Comercial',
      'gerente_financeiro': 'Gerente Financeiro',
      'gerente_marketing': 'Gerente de Marketing',
      'gerente_producao': 'Gerente de Produção',
      'gerente_logistica': 'Gerente de Logística',
      'colaborador': 'Colaborador'
    };
   return roleLabels[role] || role;
  };

  // Show loading state while checking authentication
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

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
              <Settings className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Configurações</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie suas configurações de perfil, empresa e sistema
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="perfil" className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="integracoes" className="flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Integrações
          </TabsTrigger>
          <TabsTrigger value="seguranca" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Segurança
          </TabsTrigger>
          <TabsTrigger value="notificacoes" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="sistema" className="flex items-center gap-2">
            <Database className="w-4 h-4" />
            Sistema
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="usuarios" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Usuários
            </TabsTrigger>
          )}
          {isAdmin && (
            <TabsTrigger value="aprovacao" className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Aprovação
            </TabsTrigger>
          )}
          {isSuperAdmin && (
             <TabsTrigger value="visual-builder" className="flex items-center gap-2">
                <Paintbrush className="w-4 h-4" />
                Visual Builder
             </TabsTrigger>
          )}
          {isSuperAdmin && (
             <TabsTrigger value="fluxos" className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Fluxos (LogicFlow)
             </TabsTrigger>
          )}

        </TabsList>

        {/* Visual Builder Hub - Unified Admin Panel */}
        {isSuperAdmin && (
             <TabsContent value="visual-builder" className="space-y-6">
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
             </TabsContent>
        )}

        {/* Visual Builder Hub - Unified Admin Panel */}
        {isSuperAdmin && (
             <TabsContent value="visual-builder" className="space-y-6">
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
             </TabsContent>
        )}

        <TabsContent value="perfil" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Informações Pessoais
              </CardTitle>
              <CardDescription>
                Atualize suas informações de perfil
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitUser(onSubmitUser)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        </TabsContent>

        <TabsContent value="integracoes" className="space-y-6">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Integrações de Marketing</h3>
              <p className="text-muted-foreground mb-6">
                Conecte suas plataformas de anúncios para visualizar métricas em tempo real
              </p>
            </div>
            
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
        </TabsContent>

        <TabsContent value="seguranca" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Segurança
              </CardTitle>
              <CardDescription>
                Gerencie suas configurações de segurança
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium">Alterar Senha</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Para alterar sua senha, você será redirecionado para a tela de autenticação.
                  </p>
                  <Button variant="outline">
                    Alterar Senha
                  </Button>
                </div>

                <Separator />

                <div>
                  <h4 className="text-sm font-medium">Sessões Ativas</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    Gerencie suas sessões ativas no sistema.
                  </p>
                  <Button variant="outline">
                    Ver Sessões
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notificacoes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Preferências de Notificação
              </CardTitle>
              <CardDescription>
                Configure como deseja receber notificações
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Notificações por E-mail</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações importantes por e-mail
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Notificações Push</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações em tempo real no navegador
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Alertas de Estoque Baixo</Label>
                    <p className="text-sm text-muted-foreground">
                      Seja notificado quando produtos estiverem com estoque baixo
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Atualizações de Pedidos</Label>
                    <p className="text-sm text-muted-foreground">
                      Receba notificações sobre mudanças de status dos pedidos
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sistema" className="space-y-6">
          {isAdmin && (
            <div className="mb-6">
              <BusinessTypeSelector />
            </div>
          )}
          {/* Card de Seleção de Sistema - Exclusivo para Admin */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="w-5 h-5" />
                  Seleção de Sistema
                </CardTitle>
                <CardDescription>
                  Alterne entre os sistemas disponíveis (Barão dos Móveis e Barão das Madeiras)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Sistema Atual</p>
                    <p className="text-lg font-semibold text-primary">
                      {companies?.find(c => c.id === userProfile?.company_id)?.name || 'Nenhum sistema selecionado'}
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
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Configurações do Sistema
              </CardTitle>
              <CardDescription>
                Configurações gerais do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitSystem(onSubmitSystem)} className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tema</Label>
                    <Controller
                      name="theme"
                      control={systemControl}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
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
                          <SelectTrigger>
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
                          <SelectTrigger>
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

                  <Separator />

                  {isSuperAdmin && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label className="text-base">Visualização do Menu Lateral</Label>
                          <p className="text-sm text-muted-foreground">
                            Ativar ou desativar a visualização global do menu lateral de navegação em todo o sistema. Quando desativado, o menu lateral fica oculto e o botão de alternância no cabeçalho não será exibido.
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
                                // Aplica a mudança imediatamente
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
                </div>

                <Separator />

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateSystemMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {updateSystemMutation.isPending ? "Salvando..." : "Salvar Configurações"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="usuarios" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Gerenciamento de Usuários
                </CardTitle>
                <CardDescription>
                  Gerencie perfis, permissões e status dos usuários do sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome</TableHead>
                          <TableHead>E-mail</TableHead>
                          <TableHead>Perfil</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Empresa</TableHead>
                          <TableHead>Criado em</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allUsers?.map((user) => (
                          <TableRow key={user.id}>
                            <TableCell className="font-medium">{user.name}</TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {getRoleMetadata(user.role)?.label || user.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge 
                                variant={
                                  user.status === 'approved' ? 'default' : 
                                  user.status === 'pending' ? 'secondary' : 'destructive'
                                }
                              >
                                {user.status === 'approved' ? 'Aprovado' : 
                                 user.status === 'pending' ? 'Pendente' : 'Congelado'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {user.companies?.name || '-'}
                            </TableCell>
                            <TableCell>
                              {new Date(user.created_at).toLocaleDateString('pt-BR')}
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0 bg-background border z-50">
                                    <span className="sr-only">Abrir menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-background border z-50">
                                  {user.status === 'pending' && (
                                    <>
                                      <DropdownMenuItem 
                                        onClick={() => handleApproveUser(user.user_id)}
                                        className="cursor-pointer text-green-600 focus:text-green-600"
                                      >
                                        <CheckCircle className="mr-2 h-4 w-4" />
                                        Aprovar
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                    </>
                                  )}
                                   <DropdownMenuItem 
                                     onClick={() => handleEditUser(user.user_id, user.role, user.company_id)}
                                     className="cursor-pointer"
                                   >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Editar Perfil
                                  </DropdownMenuItem>
                                  <DropdownMenuItem 
                                    onClick={() => handleToggleUserStatus(user.user_id, user.status)}
                                    className="cursor-pointer"
                                  >
                                    <Lock className="mr-2 h-4 w-4" />
                                    {user.status === 'approved' ? 'Congelar' : 'Descongelar'}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem 
                                    onClick={() => handleDeleteUser(user.user_id)}
                                    className="cursor-pointer text-destructive focus:text-destructive"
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
                </div>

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
                       <div className="space-y-2">
                         <Label htmlFor="role-select">Perfil/Função</Label>
                         <Select value={selectedUserRole} onValueChange={setSelectedUserRole}>
                           <SelectTrigger className="bg-background border">
                             <SelectValue placeholder="Selecione o perfil" />
                           </SelectTrigger>
                <SelectContent className="bg-background border z-50">
                  {/* Apenas as 10 roles oficiais - nenhuma outra é permitida */}
                  {OFFICIAL_ROLES_ARRAY.map((role) => {
                    // Super Admin só aparece para gutorazevedo@gmail.com
                    if (role.key === 'superadmin' && userProfile?.email !== 'gutorazevedo@gmail.com') {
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
                         <Label htmlFor="company-select">Empresa</Label>
                         <Select value={selectedUserCompany} onValueChange={setSelectedUserCompany}>
                           <SelectTrigger className="bg-background border">
                             <SelectValue placeholder="Selecione a empresa" />
                           </SelectTrigger>
                            <SelectContent className="bg-background border z-50">
                              <SelectItem value="none">Nenhuma empresa</SelectItem>
                              {companies?.map((company) => (
                                <SelectItem key={company.id} value={company.id}>
                                  {company.name} ({company.code})
                                </SelectItem>
                              ))}
                            </SelectContent>
                         </Select>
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
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {isAdmin && (
          <TabsContent value="aprovacao" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Aprovação de Cadastro
                </CardTitle>
                <CardDescription>
                  Aprove cadastros de usuários e defina a empresa correspondente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium">Aprovação de Usuários</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      Aprove novos cadastros e defina se o usuário pertence à Barão Madeiras ou Barão Móveis.
                    </p>
                    
                     {/* Lista de usuários pendentes */}
                     {allUsers?.filter(user => user.status === 'pending').length === 0 ? (
                       <p className="text-muted-foreground text-center py-4">
                         Não há usuários pendentes para aprovação.
                       </p>
                     ) : (
                       <div className="space-y-3">
                         {allUsers?.filter(user => user.status === 'pending').map((user) => (
                           <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                             <div className="flex-1">
                               <h4 className="font-medium">{user.name}</h4>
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
                                     {/* Profile and Company Information Section */}
                                     <div className="space-y-4">
                                       <h4 className="text-sm font-medium text-foreground">Informações do Perfil</h4>
                                       <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                                         <div className="grid grid-cols-2 gap-4">
                                           <div>
                                             <Label className="text-xs text-muted-foreground">Nome</Label>
                                             <p className="text-sm font-medium">{user.name || 'N/A'}</p>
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
                                          <SelectContent className="bg-background border z-50">
                                            {companies && companies.length > 0 ? (
                                              companies.map((company) => (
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
                                        disabled={approveUserMutation.isPending || !selectedCompany || !companies || companies.length === 0}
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
          </TabsContent>
        )}

        <TabsContent value="auditoria" className="space-y-6">
          <SecurityAuditDashboard />
        </TabsContent>

        <TabsContent value="empresa" className="space-y-6">
          <CompanyUserManager />
        </TabsContent>
        <TabsContent value="fluxos" className="space-y-6">
           <LogicBuilderPage />
        </TabsContent>
      </Tabs>

      {/* System Selector Modal */}
      <SystemSelectorModal 
        open={systemSelectorOpen}
        onOpenChange={setSystemSelectorOpen}
      />
    </div>
  );
};

export default Configuracoes;