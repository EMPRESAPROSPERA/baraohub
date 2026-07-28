import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useToast } from "@/core/ui/hooks/useToast";
import { useIsSuperAdmin } from "@/core/modules/users/hooks/useUserPermissions";
import { OFFICIAL_ROLES_ARRAY, getRoleMetadata, mapLegacyRoleToOfficial } from "@/core/modules/users/types/officialRoles";

import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Label } from "@/core/ui/library/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpNarrowWide,
  ChartColumn,
  CheckCircle,
  ChevronDown,
  CircleCheck,
  Columns2,
  Copy,
  Database,
  Edit,
  Filter,
  Grid3X3,
  History,
  KeyRound,
  List,
  Lock,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Settings,
  Shield,
  SquarePen,
  Trash2,
  TrendingUp,
  UserPlus,
  Users
} from "lucide-react";
import { Input } from "@/core/ui/library/input";

export default function GlobalUsers() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSuperAdmin = useIsSuperAdmin();
  const [activeTab, setActiveTab] = useState("overview");
  
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUserRole, setSelectedUserRole] = useState("");
  const [selectedUserCompanies, setSelectedUserCompanies] = useState<string[]>([]);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  
  // New States for Users Tab
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [userViewMode, setUserViewMode] = useState<"grid" | "list">("grid");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [userSortOrder, setUserSortOrder] = useState<"name-asc" | "name-desc" | "newest">("name-asc");
  const [userCompanyFilter, setUserCompanyFilter] = useState("all");
  const [internalTab, setInternalTab] = useState("approved");
  const [accessInternalTab, setAccessInternalTab] = useState("levels");
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [temporaryPasswordDialogOpen, setTemporaryPasswordDialogOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    companyId: "",
    role: "vendedor",
  });
  const [passwordTarget, setPasswordTarget] = useState<{
    userId: string;
    name: string;
    email: string;
  } | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState("");

  const getOfficialUserRole = (user: { role?: string | null; profile_type?: string | null }) =>
    mapLegacyRoleToOfficial(user.profile_type || user.role || "colaborador");

  // Fetch all users
  const { data: allUsers, isLoading: loadingUsers } = useQuery({
    queryKey: ['global-all-users'],
    queryFn: async () => {
      const { data: users, error } = await supabase
        .from(TABLES.PROFILES)
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const { data: userCompanies } = await supabase
        .from(TABLES.CORE_USER_COMPANIES)
        .select('user_id, company_id');
        
      return users?.map(u => ({
        ...u,
        companyIds: userCompanies?.filter(uc => uc.user_id === u.user_id)?.map(uc => uc.company_id) || []
      })) || [];
    }
  });

  // Fetch companies
  const { data: companies } = useQuery({
    queryKey: ['global-companies'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_user_accessible_companies');
      if (error) throw error;
      return (data || []).map((c: unknown) => ({
        id: c.id,
        code: c.code,
        name: c.trade_name,
        ...c
      }));
    }
  });

  // Mutations
  const updateUserRoleMutation = useMutation({
    mutationFn: async ({ userId, role, companyIds, temporaryPassword }: { userId: string; role: unknown; companyIds?: string[]; temporaryPassword?: string }) => {
      const { data, error } = await supabase.functions.invoke('user-management', {
        body: {
          action: 'release_access',
          userId,
          profileData: {
            role,
            company_ids: companyIds,
            temporary_password: temporaryPassword || undefined,
          },
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['global-all-users'] });
      setTemporaryPassword("");
      toast({
        title: "Acesso liberado",
        description: data?.temporaryPassword
          ? `Senha provisória (anote agora): ${data.temporaryPassword}`
          : "O perfil e os vínculos foram atualizados.",
        duration: 12000,
      });
      setEditUserDialogOpen(false);
    }
  });

  const createUserMutation = useMutation({
    mutationFn: async () => {
      const body = buildCreatePanelUserRequest(newUser);
      const { data, error } = await supabase.functions.invoke("user-management", {
        body,
      });
      if (error || data?.error || !data?.success) {
        throw new Error(await getUserManagementErrorMessage(error, data));
      }
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["global-all-users"] });
      toast({
        title: "Acesso liberado",
        description:
          "O colaborador já pode entrar com o identificador e a senha temporária definidos pelo administrador.",
      });
      setNewUser({ name: "", email: "", password: "", companyId: "", role: "vendedor" });
      setCreateUserDialogOpen(false);
      setActiveTab("users");
      setInternalTab("approved");
    },
    onError: (error: Error) => {
      toast({
        title: "Não foi possível liberar o acesso",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const temporaryPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!passwordTarget) throw new Error("Selecione um usuário.");
      const body = buildTemporaryPasswordRequest(
        passwordTarget.userId,
        temporaryPassword,
      );
      const { data, error } = await supabase.functions.invoke("user-management", {
        body,
      });
      if (error || data?.error || !data?.success) {
        throw new Error(await getUserManagementErrorMessage(error, data));
      }
      return data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["global-all-users"] });
      toast({
        title: "Senha temporária definida",
        description:
          "O acesso foi liberado. O colaborador deverá trocar a senha no primeiro login.",
      });
      setTemporaryPassword("");
      setPasswordTarget(null);
      setTemporaryPasswordDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Não foi possível redefinir a senha",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Tem certeza que deseja excluir este usuário permanentemente?")) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('user-management', { 
        body: { action: 'delete_user', userId } 
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      
      toast({ title: "Usuário excluído" });
      queryClient.invalidateQueries({ queryKey: ['global-all-users'] });
    } catch (e: unknown) {
      toast({ title: "Erro ao excluir", description: e.message, variant: "destructive" });
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'approved' ? 'rejected' : 'approved';
    const { data, error } = await supabase.functions.invoke('user-management', {
      body: { action: newStatus === 'approved' ? 'approve_user' : 'reject_user', userId },
    });

    if (error || data?.error) {
      toast({ title: "Erro ao atualizar status", variant: "destructive" });
    } else {
      toast({
        title: newStatus === 'approved' ? "Acesso liberado" : "Usuário suspenso",
        description: data?.temporaryPassword
          ? `Senha provisória (anote agora): ${data.temporaryPassword}`
          : undefined,
        duration: 12000,
      });
      queryClient.invalidateQueries({ queryKey: ['global-all-users'] });
    }
    toast({ title: newStatus === 'approved' ? "Usuário ativo" : "Usuário suspenso" });
    queryClient.invalidateQueries({ queryKey: ['global-all-users'] });
  };

  const handleEditUser = (userId: string, currentRole: string, tiedCompanies: string[] = []) => {
    setSelectedUserId(userId);
    setSelectedUserRole(mapLegacyRoleToOfficial(currentRole));
    setSelectedUserCompanies(tiedCompanies);
    setTemporaryPassword("");
    setEditUserDialogOpen(true);
  };

  const openCreateUserDialog = () => {
    const moveisCompany = companies?.find((company) =>
      `${company.code ?? ""} ${company.name ?? ""}`.toLowerCase().includes("moveis"),
    );
    setNewUser({
      name: "",
      email: "",
      password: "",
      companyId: moveisCompany?.id || companies?.[0]?.id || "",
      role: "vendedor",
    });
    setCreateUserDialogOpen(true);
  };

  const openTemporaryPasswordDialog = (user: unknown) => {
    const typedUser = user as {
      user_id: string;
      first_name?: string | null;
      last_name?: string | null;
      email?: string | null;
    };
    setPasswordTarget({
      userId: typedUser.user_id,
      name:
        `${typedUser.first_name ?? ""} ${typedUser.last_name ?? ""}`.trim() ||
        "Colaborador",
      email: typedUser.email ?? "",
    });
    setTemporaryPassword("");
    setTemporaryPasswordDialogOpen(true);
  };

  const handleSaveUserEdit = () => {
    if (!selectedUserId) return;
    updateUserRoleMutation.mutate({
      userId: selectedUserId,
      role: selectedUserRole,
      companyIds: selectedUserCompanies,
      temporaryPassword,
    });
  };

  // Stats calculation
  const stats = {
    total: allUsers?.length || 0,
    active: allUsers?.filter(u => u.status === 'approved').length || 0,
    pending: allUsers?.filter(u => u.status === 'pending').length || 0,
    roles: OFFICIAL_ROLES_ARRAY.length
  };
  const canSubmitNewUser =
    Boolean(newUser.name.trim()) &&
    /^\S+@\S+\.\S+$/.test(newUser.email.trim()) &&
    newUser.password.length >= 8 &&
    Boolean(newUser.companyId) &&
    Boolean(newUser.role);
  const canSubmitTemporaryPassword =
    Boolean(passwordTarget?.userId) && temporaryPassword.length >= 8;

  return (
    <ModularLayout>
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40 animate-in fade-in duration-500">
        
        {/* Rich Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Gestão de Usuários e Permissões</h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 font-medium">Sistema completo de gerenciamento de usuários, roles e níveis de acesso</p>
          </div>
          <Button variant="ghost" size="sm" className="rounded-full h-8 w-8 text-muted-foreground" onClick={() => navigate('/configuracoes')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </div>

        {/* Dynamic Content with Tabs */}
        <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="bg-muted p-1 text-muted-foreground grid w-full grid-cols-5 bg-gradient-to-r from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-800 border border-slate-300/60 dark:border-slate-700/60 shadow-sm flex-shrink-0 mb-4 h-10 rounded-xl">
              <TabsTrigger value="overview" className="flex items-center gap-2 text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all duration-300">
                <ChartColumn className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Visão Geral</span>
              </TabsTrigger>
              <TabsTrigger value="users" className="flex items-center gap-2 text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all duration-300">
                <Users className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Usuários</span>
              </TabsTrigger>
              <TabsTrigger value="roles" className="flex items-center gap-2 text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all duration-300">
                <Shield className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Roles</span>
              </TabsTrigger>
              <TabsTrigger value="access" className="flex items-center gap-2 text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all duration-300">
                <Settings className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Acessos</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2 text-xs font-semibold data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg transition-all duration-300">
                <History className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Histórico</span>
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 min-h-0 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
              
              <TabsContent value="overview" className="mt-0 space-y-6 animate-in slide-in-from-left-4 duration-500">
                {/* Hero Card */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 p-8 text-white shadow-xl shadow-purple-500/20">
                  <div className="relative z-10">
                    <h1 className="text-3xl font-bold mb-2">Gestão de Usuários e Permissões</h1>
                    <p className="text-blue-100 text-lg mb-6 max-w-2xl">Gestão unificada com controle de níveis hierárquicos, multiplas empresas e auditoria em tempo real.</p>
                    <div className="flex flex-wrap gap-2">
                       <Badge variant="outline" className="bg-white/10 text-white border-white/20 px-3 py-1">Níveis Hierárquicos (0-7)</Badge>
                       <Badge variant="outline" className="bg-white/10 text-white border-white/20 px-3 py-1">Controle Multi-Empresa</Badge>
                       <Badge variant="outline" className="bg-white/10 text-white border-white/20 px-3 py-1">Audit Log Inteligente</Badge>
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl opacity-50"></div>
                  <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24 blur-3xl opacity-50"></div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="border-t-4 border-t-blue-500 hover:shadow-lg transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                          <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.total}</div>
                      </div>
                      <h3 className="font-bold text-xs uppercase text-muted-foreground tracking-widest">Total de Usuários</h3>
                    </CardContent>
                  </Card>
                  
                  <Card className="border-t-4 border-t-green-500 hover:shadow-lg transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-10 w-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                          <Activity className="h-5 w-5 text-green-600 dark:text-green-400" />
                        </div>
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.active}</div>
                      </div>
                      <h3 className="font-bold text-xs uppercase text-muted-foreground tracking-widest">Usuários Ativos</h3>
                    </CardContent>
                  </Card>
                  
                  <Card className="border-t-4 border-t-orange-500 hover:shadow-lg transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-10 w-10 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                          <UserPlus className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                        </div>
                        <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.pending}</div>
                      </div>
                      <h3 className="font-bold text-xs uppercase text-muted-foreground tracking-widest">Aguardando Aprovação</h3>
                    </CardContent>
                  </Card>
                  
                  <Card className="border-t-4 border-t-purple-500 hover:shadow-lg transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                          <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{stats.roles}</div>
                      </div>
                      <h3 className="font-bold text-xs uppercase text-muted-foreground tracking-widest">Roles do Sistema</h3>
                    </CardContent>
                  </Card>
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-xl border bg-card/60 p-6 shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-foreground">Gestão de Equipes</h3>
                        <p className="text-xs text-muted-foreground uppercase tracking-tight">Controle granular de acessos</p>
                      </div>
                    </div>
                    <ul className="space-y-3 text-sm text-foreground/80">
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500" /> Edição completa de perfis e funções</li>
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500" /> Vincular um usuário a múltiplas empresas</li>
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500" /> Filtros avançados por unidade de negócio</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border bg-card/60 p-6 shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg shadow-pink-500/20">
                        <Shield className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-foreground">Segurança & Níveis</h3>
                        <p className="text-xs text-muted-foreground uppercase tracking-tight">Hierarquia hierárquica completa</p>
                      </div>
                    </div>
                    <ul className="space-y-3 text-sm text-foreground/80">
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-purple-500 shadow-sm shadow-purple-500" /> Definição de níveis de segurança de 0 a 7</li>
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-purple-500 shadow-sm shadow-purple-500" /> Bloqueio/Suspensão instantânea de credenciais</li>
                      <li className="flex items-center gap-2"><div className="h-1.5 w-1.5 rounded-full bg-purple-500 shadow-sm shadow-purple-500" /> Auditoria de acessos indevidos</li>
                    </ul>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="users" className="mt-0 space-y-6 animate-in slide-in-from-right-4 duration-500 pb-10">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
                      <Users className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold">Gestão de Usuários</h2>
                      <p className="text-muted-foreground">Gerencie perfis, permissões e acessos</p>
                    </div>
                  </div>
                  <Button
                    onClick={openCreateUserDialog}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 font-bold rounded-xl shadow-lg"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Novo colaborador
                  </Button>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-t-4 border-t-blue-500">
                    <div className="p-6 pt-4 text-center sm:text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Total</p>
                          <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
                        </div>
                        <Users className="h-8 w-8 text-blue-500/20" />
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-t-4 border-t-green-500">
                    <div className="p-6 pt-4 text-center sm:text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Ativos</p>
                          <p className="text-2xl font-bold text-green-600">{stats.active}</p>
                        </div>
                        <Activity className="h-8 w-8 text-green-500/20" />
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-t-4 border-t-orange-500">
                    <div className="p-6 pt-4 text-center sm:text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Pendentes</p>
                          <p className="text-2xl font-bold text-orange-600">{stats.pending}</p>
                        </div>
                        <UserPlus className="h-8 w-8 text-orange-500/20" />
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-t-4 border-t-gray-500">
                    <div className="p-6 pt-4 text-center sm:text-left">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Inativos</p>
                          <p className="text-2xl font-bold text-muted-foreground dark:text-muted-foreground/80">
                            {allUsers?.filter(u => u.status === 'rejected' || u.status === 'suspended').length || 0}
                          </p>
                        </div>
                        <Trash2 className="h-8 w-8 text-gray-500/20" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Security Alert */}
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/10 dark:to-emerald-900/10 dark:border-green-800/30">
                  <div className="flex items-center gap-3 p-4">
                    <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                      <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-800 dark:text-green-200">Sistema Seguro Ativo</h4>
                      <p className="text-sm text-green-600 dark:text-green-400/80">Políticas RLS aplicadas. Apenas administradores podem alterar papéis e status de usuários.</p>
                    </div>
                  </div>
                </div>

                <div className="w-full">
                  <Tabs value={internalTab} onValueChange={setInternalTab} className="w-full">
                    <TabsList className="bg-muted p-1 text-muted-foreground grid w-full grid-cols-2 h-10 rounded-xl mb-6">
                      <TabsTrigger value="pending" className="flex items-center gap-2 text-sm font-medium rounded-lg transition-all duration-300">
                        Usuários Pendentes
                        <Badge variant="secondary" className="bg-yellow-500 text-white ml-2 h-5 min-w-5 flex items-center justify-center px-1">
                          {stats.pending}
                        </Badge>
                      </TabsTrigger>
                      <TabsTrigger value="approved" className="flex items-center gap-2 text-sm font-medium rounded-lg transition-all duration-300">
                        Usuários Aprovados
                        <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 ml-2 h-5 min-w-5 flex items-center justify-center px-1">
                          {stats.active}
                        </Badge>
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="pending" className="mt-2 space-y-4">
                      {allUsers?.filter(u => u.status === 'pending').length === 0 ? (
                        <div className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed border-border/40">
                          <CheckCircle className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                          <p className="text-muted-foreground font-medium">Nenhum usuário aguardando aprovação.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {allUsers?.filter(u => u.status === 'pending').map((user) => (
                            <Card key={user.user_id} className="overflow-hidden border-2 border-orange-200 dark:border-orange-900/30 group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 rounded-2xl bg-gradient-to-br from-white to-gray-50/50 dark:from-slate-900 dark:to-slate-900/50">
                              <CardHeader className="p-5 pb-4">
                                <div className="flex items-start gap-4">
                                  <div className="relative">
                                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-bold text-xl shadow-lg ring-2 ring-white dark:ring-slate-800 ring-offset-2 transition-transform group-hover:scale-105 uppercase">
                                      {(user.first_name?.charAt(0) || user.email?.charAt(0) || '?')}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-orange-400 rounded-full border-2 border-white dark:border-slate-800 shadow-md animate-pulse"></div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <h3 className="text-base font-bold truncate text-foreground mb-0.5">
                                      {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Sem nome'}
                                    </h3>
                                    <p className="text-xs text-muted-foreground truncate mb-2">{user.email}</p>
                                    <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800 text-[10px] font-bold">
                                      Pendente
                                    </Badge>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent className="px-5 pb-5 pt-0 flex gap-2">
                                <Button 
                                  onClick={() => handleToggleUserStatus(user.user_id, 'pending')}
                                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:opacity-90 font-bold h-9 rounded-xl shadow-md text-xs"
                                >
                                  Aprovar
                                </Button>
                                <Button 
                                  variant="outline" 
                                  onClick={() => handleDeleteUser(user.user_id)}
                                  className="flex-1 border-2 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-900/30 dark:hover:bg-red-950 font-bold h-9 rounded-xl text-xs"
                                >
                                  Rejeitar
                                </Button>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="approved" className="mt-2 space-y-6">
                      {/* Search & Filter Header */}
                      <div className="rounded-lg bg-card text-card-foreground mp-glass-card-hover-safe border-0 shadow-lg bg-gradient-to-br from-white via-gray-50 to-blue-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/50">
                        <div className="p-6">
                          <div className="space-y-5">
                            <div className="flex gap-4 items-center flex-wrap sm:flex-nowrap">
                              <div className="relative flex-1 w-full">
                                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                                  <Search className="h-5 w-5 text-blue-500" />
                                </div>
                                <Input 
                                  className="pl-12 h-12 text-base border-2 border-border/60 dark:border-border/40 focus:border-blue-400 rounded-xl shadow-sm transition-all duration-200 bg-background" 
                                  placeholder="Pesquisar usuários por nome ou email..." 
                                  value={userSearchQuery}
                                  onChange={(e) => setUserSearchQuery(e.target.value)}
                                />
                              </div>
                              <div className="flex items-center gap-1 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 border-2 border-blue-200 dark:border-blue-900/30 rounded-xl p-1.5 shadow-sm">
                                <Button 
                                  variant={userViewMode === 'grid' ? 'default' : 'ghost'} 
                                  size="sm" 
                                  className={`text-xs h-9 px-4 rounded-lg transition-all duration-200 ${userViewMode === 'grid' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' : 'hover:bg-blue-100 dark:hover:bg-slate-700'}`}
                                  onClick={() => setUserViewMode('grid')}
                                  title="Visualização em Grid"
                                >
                                  <Grid3X3 className="h-4 w-4 mr-2" />
                                  <span className="hidden sm:inline">Grid</span>
                                </Button>
                                <Button 
                                  variant={userViewMode === 'list' ? 'default' : 'ghost'} 
                                  size="sm" 
                                  className={`text-xs h-9 px-4 rounded-lg transition-all duration-200 ${userViewMode === 'list' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' : 'hover:bg-blue-100 dark:hover:bg-slate-700'}`}
                                  onClick={() => setUserViewMode('list')}
                                  title="Visualização em Lista"
                                >
                                  <List className="h-4 w-4 mr-2" />
                                  <span className="hidden sm:inline">Lista</span>
                                </Button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                              {/* Role Filter */}
                              <div className="bg-background rounded-lg border-2 border-purple-200 hover:border-purple-400 dark:border-purple-900/30 dark:hover:border-purple-800 transition-colors shadow-sm">
                                <Select value={userRoleFilter} onValueChange={setUserRoleFilter}>
                                  <SelectTrigger className="border-0 focus:ring-0 h-11 bg-transparent">
                                    <div className="flex items-center gap-2">
                                      <Shield className="h-4 w-4 text-purple-600" />
                                      <span className="font-medium text-sm">
                                        {userRoleFilter === 'all' ? 'Todos os papéis' : getRoleMetadata(userRoleFilter)?.label || userRoleFilter}
                                      </span>
                                    </div>
                                  </SelectTrigger>
                                  <SelectContent className="rounded-xl">
                                    <SelectItem value="all">Todos os papéis</SelectItem>
                                    {OFFICIAL_ROLES_ARRAY.map(role => (
                                      <SelectItem key={role.key} value={role.key}>{role.label}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Status Filter */}
                              <div className="bg-background rounded-lg border-2 border-green-200 hover:border-green-400 dark:border-green-900/30 dark:hover:border-green-800 transition-colors shadow-sm">
                                <Select value={userStatusFilter} onValueChange={setUserStatusFilter}>
                                  <SelectTrigger className="border-0 focus:ring-0 h-11 bg-transparent">
                                    <div className="flex items-center gap-2">
                                      <Activity className="h-4 w-4 text-green-600" />
                                      <span className="font-medium text-sm">
                                        {userStatusFilter === 'all' ? 'Todos os status' : userStatusFilter === 'approved' ? 'Aprovado' : 'Pendente'}
                                      </span>
                                    </div>
                                  </SelectTrigger>
                                  <SelectContent className="rounded-xl">
                                    <SelectItem value="all">Todos os status</SelectItem>
                                    <SelectItem value="approved">Aprovado</SelectItem>
                                    <SelectItem value="pending">Pendente</SelectItem>
                                    <SelectItem value="rejected">Suspenso</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Sort Filter */}
                              <div className="bg-background rounded-lg border-2 border-orange-200 hover:border-orange-400 dark:border-orange-900/30 dark:hover:border-orange-800 transition-colors shadow-sm">
                                <Select value={userSortOrder} onValueChange={(val: unknown) => setUserSortOrder(val)}>
                                  <SelectTrigger className="border-0 focus:ring-0 h-11 bg-transparent">
                                    <div className="flex items-center gap-2">
                                      <ArrowUpNarrowWide className="h-4 w-4 text-orange-600" />
                                      <span className="font-medium text-sm truncate">
                                        {userSortOrder === 'name-asc' ? 'Nome (A-Z)' : userSortOrder === 'name-desc' ? 'Nome (Z-A)' : 'Mais Recentes'}
                                      </span>
                                    </div>
                                  </SelectTrigger>
                                  <SelectContent className="rounded-xl">
                                    <SelectItem value="name-asc">Nome (A-Z)</SelectItem>
                                    <SelectItem value="name-desc">Nome (Z-A)</SelectItem>
                                    <SelectItem value="newest">Mais Recentes</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Count Info */}
                              <div className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-900/30 rounded-xl shadow-sm h-11">
                                <Users className="h-4 w-4 text-blue-600" />
                                <span className="text-sm font-medium">
                                  <span className="text-lg font-bold text-blue-600">
                                    {allUsers?.filter(u => {
                                      const uName = `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase();
                                      const matchesSearch = !userSearchQuery || uName.includes(userSearchQuery.toLowerCase()) || u.email?.toLowerCase().includes(userSearchQuery.toLowerCase());
                                      const matchesRole = userRoleFilter === "all" || getOfficialUserRole(u) === userRoleFilter;
                                      const matchesStatus = userStatusFilter === "all" || u.status === userStatusFilter;
                                      const matchesCompany = userCompanyFilter === "all" || (u.companyIds && u.companyIds.includes(userCompanyFilter));
                                      return matchesSearch && matchesRole && matchesStatus && matchesCompany && u.status === 'approved';
                                    }).length || 0}
                                  </span> aprovados
                                </span>
                              </div>

                              {/* Company Filter */}
                              <div className="bg-background rounded-lg border-2 border-blue-200 hover:border-blue-400 dark:border-blue-900/30 dark:hover:border-blue-800 transition-colors shadow-sm">
                                <Select value={userCompanyFilter} onValueChange={setUserCompanyFilter}>
                                  <SelectTrigger className="border-0 focus:ring-0 h-11 bg-transparent">
                                    <div className="flex items-center gap-2">
                                      <Database className="h-4 w-4 text-blue-600" />
                                      <span className="font-medium text-sm truncate max-w-[120px]">
                                        {userCompanyFilter === 'all' ? 'Todas as Empresas' : companies?.find(c => c.id === userCompanyFilter)?.name || 'Empresa'}
                                      </span>
                                    </div>
                                  </SelectTrigger>
                                  <SelectContent className="rounded-xl">
                                    <SelectItem value="all">Todas as Empresas</SelectItem>
                                    {companies?.map(company => (
                                      <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* User Display Grid/List */}
                      <div className={userViewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}>
                        {allUsers?.filter(u => {
                          const uName = `${u.first_name || ''} ${u.last_name || ''}`.toLowerCase();
                          const matchesSearch = !userSearchQuery || uName.includes(userSearchQuery.toLowerCase()) || u.email?.toLowerCase().includes(userSearchQuery.toLowerCase());
                          const matchesRole = userRoleFilter === "all" || getOfficialUserRole(u) === userRoleFilter;
                          const matchesStatus = userStatusFilter === "all" || u.status === userStatusFilter;
                          const matchesCompany = userCompanyFilter === "all" || (u.companyIds && u.companyIds.includes(userCompanyFilter));
                          return matchesSearch && matchesRole && matchesStatus && matchesCompany && u.status === 'approved';
                        })
                        .sort((a, b) => {
                          const aName = `${a.first_name || ''} ${a.last_name || ''}`;
                          const bName = `${b.first_name || ''} ${b.last_name || ''}`;
                          if (userSortOrder === "name-asc") return aName.localeCompare(bName);
                          if (userSortOrder === "name-desc") return bName.localeCompare(aName);
                          if (userSortOrder === "newest") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                          return 0;
                        })
                        .map((user) => {
                          const roleMeta = getRoleMetadata(getOfficialUserRole(user));
                          
                          if (userViewMode === 'grid') {
                            return (
                              <Card key={user.user_id} className="overflow-hidden group relative hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 bg-gradient-to-br from-white to-gray-50/50 dark:from-slate-900 dark:to-slate-900/50 rounded-2xl shadow-lg border border-border/40">
                                <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${roleMeta?.color || 'from-blue-500 to-indigo-600'}`}></div>
                                <CardHeader className="p-5 pb-4">
                                  <div className="flex items-start gap-4">
                                    <div className="relative">
                                      <div className={`h-14 w-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg ring-2 ring-white dark:ring-slate-800 ring-offset-2 transition-transform group-hover:scale-105 bg-gradient-to-br ${roleMeta?.color || 'from-blue-500 to-indigo-600'} uppercase`}>
                                        {(user.first_name?.charAt(0) || user.email?.charAt(0) || '?')}
                                      </div>
                                      <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-green-500 rounded-full border-2 border-white dark:border-slate-800 shadow-md animate-pulse"></div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <h3 className="text-base font-bold truncate text-foreground mb-0.5">
                                        {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Sem nome'}
                                      </h3>
                                      <p className="text-xs text-muted-foreground truncate mb-2">{user.email}</p>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <Badge variant="outline" className={`font-bold text-[10px] uppercase shadow-sm ${roleMeta?.color?.includes('red') ? 'bg-red-50 text-red-700 border-red-200' : roleMeta?.color?.includes('purple') ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-green-50 text-green-700 border-green-200'}`}>
                                          {roleMeta?.label || user.role}
                                        </Badge>
                                        {user.companyIds && user.companyIds.length > 0 && (
                                          <Badge variant="secondary" className="text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold uppercase">
                                            {user.companyIds.length} {user.companyIds.length === 1 ? 'Unidade' : 'Unidades'}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </CardHeader>
                                <CardContent className="px-5 pb-5 flex gap-2">
                                  <Button 
                                    onClick={() => handleEditUser(user.user_id, getOfficialUserRole(user), user.companyIds)}
                                    className="flex-1 border-2 border-border/60 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-900/20 dark:hover:border-blue-900/50 bg-background/50 text-xs font-bold h-9 rounded-xl transition-all"
                                    variant="outline"
                                  >
                                    <SquarePen className="h-3.5 w-3.5 mr-1.5" /> Editar
                                  </Button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="sm" className="h-9 w-9 p-0 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-xl transition-colors shrink-0">
                                        <ChevronDown className="h-4 w-4 text-blue-600" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="p-1 min-w-[180px] rounded-xl border-border shadow-2xl">
                                      <DropdownMenuItem onClick={() => openTemporaryPasswordDialog(user)} className="cursor-pointer gap-3 font-semibold text-sm h-10">
                                        <KeyRound className="h-4 w-4 opacity-70" /> Definir senha temporária
                                      </DropdownMenuItem>
                                      <DropdownMenuItem onClick={() => handleToggleUserStatus(user.user_id, user.status)} className="cursor-pointer gap-3 font-semibold text-sm h-10">
                                        <Lock className="h-4 w-4 opacity-70" /> Suspender
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem onClick={() => handleDeleteUser(user.user_id)} className="text-destructive focus:bg-destructive/10 cursor-pointer gap-3 font-semibold text-sm h-10">
                                        <Trash2 className="h-4 w-4" /> Excluir permanentemente
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </CardContent>
                              </Card>
                            );
                          } else {
                            // List View
                            return (
                              <div key={user.user_id} className="flex items-center justify-between p-4 rounded-2xl bg-card border-2 border-border/40 hover:border-blue-400/50 transition-all hover:shadow-lg dark:bg-slate-900">
                                <div className="flex items-center gap-4">
                                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center text-white font-bold text-lg bg-gradient-to-br ${roleMeta?.color || 'from-blue-500 to-indigo-600'} uppercase`}>
                                    {(user.first_name?.charAt(0) || user.email?.charAt(0) || '?')}
                                  </div>
                                  <div className="min-w-0">
                                    <h4 className="font-bold text-foreground truncate">
                                      {user.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : 'Sem nome'}
                                    </h4>
                                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-6">
                                  <div className="hidden md:block text-right">
                                    <p className="text-[10px] text-muted-foreground font-bold uppercase mb-1">Função</p>
                                    <Badge variant="outline" className={`font-bold text-[10px] uppercase ${roleMeta?.color?.includes('red') ? 'bg-red-100 text-red-800' : roleMeta?.color?.includes('purple') ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'}`}>
                                      {roleMeta?.label}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-bold" onClick={() => handleEditUser(user.user_id, getOfficialUserRole(user), user.companyIds)}>
                                      Editar
                                    </Button>
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0 hover:bg-muted rounded-xl">
                                          <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="p-1 rounded-xl">
                                        <DropdownMenuItem onClick={() => openTemporaryPasswordDialog(user)} className="cursor-pointer gap-2 font-medium"> <KeyRound className="h-3.5 w-3.5" /> Definir senha temporária </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleToggleUserStatus(user.user_id, user.status)} className="cursor-pointer gap-2 font-medium"> <Lock className="h-3.5 w-3.5" /> Suspender </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleDeleteUser(user.user_id)} className="text-destructive gap-2 font-medium"> <Trash2 className="h-3.5 w-3.5" /> Excluir </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                        })}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </TabsContent>

              <TabsContent value="roles" className="mt-0 space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-10">
                <div className="flex items-center justify-between flex-wrap gap-4 px-1">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg">
                      <Shield className="h-7 w-7 text-white" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold">Gestão de Roles</h2>
                      <p className="text-muted-foreground">Crie funções personalizadas e configure permissões</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button className="h-14 rounded-2xl px-8 text-base bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-md font-bold">
                      <Plus className="h-5 w-5 mr-2" /> Criar Novo Role
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9 h-11 bg-background/50 border-border/60 rounded-xl" placeholder="Buscar roles por nome ou descrição..." />
                  </div>
                  <div className="flex items-center gap-1 border rounded-xl p-1 bg-card/50">
                    <Button variant="ghost" size="sm" className="h-9 rounded-lg bg-white dark:bg-slate-800 shadow-sm px-4 text-xs font-bold gap-2">
                       <Grid3X3 className="h-4 w-4" /> Grade
                    </Button>
                    <Button variant="ghost" size="sm" className="h-9 rounded-lg px-4 text-xs font-bold gap-2 opacity-60">
                       <Columns2 className="h-4 w-4" /> Kanban
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl border bg-purple-500/5 border-purple-500/20">
                    <p className="text-xs text-purple-600 dark:text-purple-400 font-bold uppercase tracking-widest">Total de Roles</p>
                    <p className="text-3xl font-bold text-purple-700 dark:text-purple-300 mt-1">{OFFICIAL_ROLES_ARRAY.length}</p>
                  </div>
                  <div className="p-5 rounded-2xl border bg-blue-500/5 border-blue-500/20">
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-widest">Roles do Sistema</p>
                    <p className="text-3xl font-bold text-blue-700 dark:text-blue-300 mt-1">{OFFICIAL_ROLES_ARRAY.filter(r => !r.key.includes('custom')).length}</p>
                  </div>
                  <div className="p-5 rounded-2xl border bg-green-500/5 border-green-500/20">
                    <p className="text-xs text-green-600 dark:text-green-400 font-bold uppercase tracking-widest">Roles Customizados</p>
                    <p className="text-3xl font-bold text-green-700 dark:text-green-300 mt-1">0</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {OFFICIAL_ROLES_ARRAY.map((role) => {
                    const metadata = getRoleMetadata(role.key);
                    return (
                      <Card key={role.key} className="overflow-hidden border-2 group hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 rounded-2xl">
                        <div className={`h-2 bg-gradient-to-r ${metadata?.color?.split(' ').slice(-2).join(' ') || 'from-blue-500 to-purple-600'}`}></div>
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`h-14 w-14 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br ${metadata?.color || 'from-blue-500 to-purple-600'}`}>
                                <Shield className="h-7 w-7 text-white" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="font-bold text-xl uppercase tracking-tighter">{role.key}</h3>
                                  <Badge variant="secondary" className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 text-[10px] font-bold">
                                    <Lock className="h-3 w-3 mr-1" /> Sistema
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{role.label}</p>
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/50">
                              <p className="text-2xl font-bold text-foreground">{(getRoleMetadata(role.key) as unknown)?.security_level ?? '?'}</p>
                              <p className="text-[10px] text-muted-foreground font-bold uppercase">Nível</p>
                            </div>
                            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/50">
                              <p className="text-2xl font-bold text-foreground">{allUsers?.filter(u => getOfficialUserRole(u) === role.key).length || 0}</p>
                              <p className="text-[10px] text-muted-foreground font-bold uppercase">Usuários</p>
                            </div>
                            <div className="text-center p-3 rounded-xl bg-muted/30 border border-border/50">
                              <p className="text-2xl font-bold text-foreground">{role.key === 'admin' || role.key === 'superadmin' ? 'Total' : 'Parcial'}</p>
                              <p className="text-[10px] text-muted-foreground font-bold uppercase">Acessos</p>
                            </div>
                          </div>
                          
                          <div className={`p-3 rounded-xl text-white text-center shadow-md bg-gradient-to-r ${metadata?.color || 'from-blue-500 to-purple-600'}`}>
                            <p className="font-bold text-sm flex items-center justify-center gap-2">
                              <CircleCheck className="h-4 w-4" /> {role.label}
                            </p>
                          </div>

                          <div className="flex gap-2 pt-2 border-t border-border/40">
                            <Button variant="outline" className="flex-1 h-9 rounded-xl text-xs font-bold hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-all">
                              <SquarePen className="h-3.5 w-3.5 mr-1.5" /> Editar
                            </Button>
                            <Button variant="outline" className="flex-1 h-9 rounded-xl text-xs font-bold hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200 transition-all">
                              <Copy className="h-3.5 w-3.5 mr-1.5" /> Clonar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="access" className="mt-0 space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-10">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg">
                    <Settings className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Configuração de Acessos</h2>
                    <p className="text-muted-foreground">Gerencie níveis de acesso e autorização de módulos</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-l-4 border-l-blue-500">
                    <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                      <h3 className="tracking-tight mp-text-gradient text-sm font-medium">Total de Níveis</h3>
                      <Shield className="h-4 w-4 text-blue-500" />
                    </div>
                    <div className="p-6 pt-0">
                      <div className="text-2xl font-bold">0</div>
                      <p className="text-xs text-muted-foreground">0 ativos, 0 personalizados</p>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-l-4 border-l-green-500">
                    <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                      <h3 className="tracking-tight mp-text-gradient text-sm font-medium">Módulos Configurados</h3>
                      <Package className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="p-6 pt-0">
                      <div className="text-2xl font-bold">0</div>
                      <p className="text-xs text-muted-foreground">de 0 módulos totais</p>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-l-4 border-l-orange-500">
                    <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                      <h3 className="tracking-tight mp-text-gradient text-sm font-medium">Níveis Ativos</h3>
                      <Activity className="h-4 w-4 text-orange-500" />
                    </div>
                    <div className="p-6 pt-0">
                      <div className="text-2xl font-bold">0</div>
                      <p className="text-xs text-muted-foreground">0 inativos</p>
                    </div>
                  </div>
                  <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe border-l-4 border-l-purple-500">
                    <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                      <h3 className="tracking-tight mp-text-gradient text-sm font-medium">Módulos Sem Regras</h3>
                      <TrendingUp className="h-4 w-4 text-purple-500" />
                    </div>
                    <div className="p-6 pt-0">
                      <div className="text-2xl font-bold">0</div>
                      <p className="text-xs text-muted-foreground">precisam de configuração</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <Tabs value={accessInternalTab} onValueChange={setAccessInternalTab} className="w-full">
                    <TabsList className="h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground grid w-full grid-cols-2">
                      <TabsTrigger value="levels" className="flex items-center gap-2">
                        <Shield className="h-4 w-4" /> Níveis de Acesso
                      </TabsTrigger>
                      <TabsTrigger value="modules" className="flex items-center gap-2">
                        <Package className="h-4 w-4" /> Autorização de Módulos
                      </TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="levels" className="mt-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                            <Input className="pl-10 w-64 h-10" placeholder="Buscar níveis..." />
                          </div>
                        </div>
                        <Button className="rounded-2xl bg-gradient-to-r from-primary to-primary-gradient text-white shadow-md hover:shadow-lg h-12 px-6 py-3 flex items-center gap-2 font-semibold">
                          <Plus className="h-4 w-4" /> Novo Nível
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="col-span-full text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed">
                          <Shield className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                          <h3 className="text-lg font-semibold mb-2">Nenhum nível de acesso encontrado</h3>
                          <p className="text-sm text-muted-foreground mb-6">Crie seu primeiro nível de acesso personalizado</p>
                          <Button className="rounded-2xl bg-gradient-to-r from-primary to-primary-gradient text-white shadow-md hover:shadow-lg h-12 px-8 py-3 font-semibold">
                            <Plus className="h-4 w-4 mr-2" /> Criar Nível de Acesso
                          </Button>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="modules" className="mt-4">
                      <div className="text-center py-20 bg-muted/20 rounded-2xl border-2 border-dashed">
                        <Package className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Configuração de Módulos</h3>
                        <p className="text-sm text-muted-foreground">Em breve: defina quais módulos estão disponíveis para cada nível de acesso.</p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </TabsContent>

              <TabsContent value="history" className="mt-0 space-y-6 animate-in slide-in-from-bottom-4 duration-500 pb-10">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                    <History className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Histórico de Alterações</h2>
                    <p className="text-muted-foreground">Últimas 30 mudanças no sistema</p>
                  </div>
                </div>
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm mp-glass-card-hover-safe">
                  <div className="p-6 flex flex-col items-center justify-center py-12">
                    <div className="h-16 w-16 rounded-full bg-muted/50 dark:bg-muted/30 flex items-center justify-center mb-4">
                      <History className="h-8 w-8 text-gray-400" />
                    </div>
                    <p className="text-muted-foreground text-center">Nenhuma mudança registrada ainda</p>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      <Dialog open={createUserDialogOpen} onOpenChange={setCreateUserDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Liberar novo colaborador</DialogTitle>
            <DialogDescription>
              O administrador define o acesso aqui. O e-mail é somente o identificador de login e não precisa receber mensagem.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="new-user-name">Nome completo</Label>
              <Input
                id="new-user-name"
                value={newUser.name}
                onChange={(event) => setNewUser((current) => ({ ...current, name: event.target.value }))}
                autoComplete="name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-user-email">Identificador de acesso</Label>
              <div className="flex gap-2">
                <Input
                  id="new-user-email"
                  type="email"
                  placeholder="nome@grupoobarao.com.br"
                  value={newUser.email}
                  onChange={(event) => setNewUser((current) => ({ ...current, email: event.target.value }))}
                  autoComplete="username"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setNewUser((current) => ({
                    ...current,
                    email: createInternalLoginIdentifier(current.name),
                  }))}
                >
                  Gerar interno
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Use um formato de e-mail; nenhuma confirmação será enviada.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new-user-password">Senha temporária</Label>
              <Input
                id="new-user-password"
                type="password"
                value={newUser.password}
                onChange={(event) => setNewUser((current) => ({ ...current, password: event.target.value }))}
                autoComplete="new-password"
                minLength={8}
              />
              <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres. A troca será exigida no primeiro login.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Empresa</Label>
                <Select value={newUser.companyId} onValueChange={(companyId) => setNewUser((current) => ({ ...current, companyId }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {companies?.map((company) => (
                      <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Função</Label>
                <Select value={newUser.role} onValueChange={(role) => setNewUser((current) => ({ ...current, role }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OFFICIAL_ROLES_ARRAY.filter((role) => !["superadmin", "admin_grupo"].includes(role.key)).map((role) => (
                      <SelectItem key={role.key} value={role.key}>{role.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateUserDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => createUserMutation.mutate()} disabled={createUserMutation.isPending || !canSubmitNewUser}>
              {createUserMutation.isPending ? "Liberando..." : "Liberar acesso"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={temporaryPasswordDialogOpen} onOpenChange={setTemporaryPasswordDialogOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Definir senha temporária</DialogTitle>
            <DialogDescription>
              {passwordTarget
                ? `${passwordTarget.name} (${passwordTarget.email}) poderá entrar imediatamente com a nova senha.`
                : "Selecione um colaborador para recuperar o acesso."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label htmlFor="temporary-password">Nova senha temporária</Label>
            <Input
              id="temporary-password"
              type="password"
              value={temporaryPassword}
              onChange={(event) => setTemporaryPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
            />
            <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres. Não envie a senha por e-mail; entregue-a diretamente ao colaborador.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTemporaryPasswordDialogOpen(false)}>Cancelar</Button>
            <Button onClick={() => temporaryPasswordMutation.mutate()} disabled={temporaryPasswordMutation.isPending || !canSubmitTemporaryPassword}>
              {temporaryPasswordMutation.isPending ? "Salvando..." : "Definir e liberar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog (Richer Styled) */}
      <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
        <DialogContent className="sm:max-w-[480px] p-0 border-0 bg-card shadow-2xl overflow-hidden rounded-2xl">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white text-center sm:text-left">
            <h2 className="text-2xl font-bold">Configurar Acessos</h2>
            <p className="text-blue-100/80 text-sm mt-1">Gerencie a função e os vínculos empresariais do usuário.</p>
          </div>
          
          <div className="p-8 space-y-8 bg-card/100">
            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Perfil/Função</Label>
              <Select value={selectedUserRole} onValueChange={setSelectedUserRole}>
                <SelectTrigger className="h-12 bg-muted/50 border-border/60 hover:border-primary/50 transition-all font-medium rounded-xl">
                  <SelectValue placeholder="Selecione o perfil" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-border shadow-xl">
                  {OFFICIAL_ROLES_ARRAY.map((role) => (
                    <SelectItem key={role.key} value={role.key} className="h-12 cursor-pointer focus:bg-muted font-medium">
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Unidades de Negócio (Empresas)</Label>
              <div className="grid grid-cols-1 gap-2 p-1 max-h-[220px] overflow-y-auto pr-2 scrollbar-thin">
                {companies?.map((company: unknown) => (
                  <div key={company.id} 
                       className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${selectedUserCompanies.includes(company.id) ? 'bg-primary/5 border-primary shadow-sm' : 'bg-muted/30 border-border/50 hover:border-primary/40'}`}
                       onClick={() => {
                         const updated = selectedUserCompanies.includes(company.id) 
                           ? selectedUserCompanies.filter(id => id !== company.id)
                           : [...selectedUserCompanies, company.id];
                         setSelectedUserCompanies(updated);
                       }}>
                    <div className="flex items-center gap-3">
                      <Checkbox 
                        checked={selectedUserCompanies.includes(company.id)}
                        onCheckedChange={() => {}} // Handled by div click
                        className="rounded-md border-primary/50 data-[state=checked]:bg-primary"
                      />
                      <div className="flex flex-col">
                        <span className="font-bold text-sm leading-tight text-foreground">{company.name}</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{company.code}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight text-center mt-2 italic">O usuário terá acesso simultâneo a todas as unidades marcadas.</p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="temporary-password" className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Senha provisória (opcional)</Label>
              <Input
                id="temporary-password"
                type="password"
                value={temporaryPassword}
                onChange={(event) => setTemporaryPassword(event.target.value)}
                placeholder="Deixe vazio para gerar automaticamente"
                minLength={8}
                className="h-12 bg-muted/50 border-border/60 rounded-xl"
              />
              <p className="text-[10px] text-muted-foreground text-center italic">A senha é exibida uma única vez e a troca será obrigatória no primeiro acesso.</p>
            </div>
          </div>

          <div className="p-6 bg-muted/30 border-t border-border/40 flex flex-col sm:flex-row gap-3">
            <Button variant="ghost" className="flex-1 font-bold h-11 rounded-xl" onClick={() => setEditUserDialogOpen(false)}>Cancelar</Button>
            <Button className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-90 font-bold h-11 rounded-xl shadow-lg shadow-blue-500/20" onClick={handleSaveUserEdit} disabled={updateUserRoleMutation.isPending}>
              {updateUserRoleMutation.isPending ? "Processando..." : "Salvar Configurações"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </ModularLayout>
  );
}
