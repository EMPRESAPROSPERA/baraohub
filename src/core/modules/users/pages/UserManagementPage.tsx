import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { UserPermissionsPanel } from '../components/UserPermissionsPanel';
import { RoleManagementPanel } from '../components/RoleManagementPanel';
import { AccessConfigurationTab } from '../components/AccessConfigurationTab';
import { PermissionGuard } from '@/core/systems/permissions/components/PermissionGuard';
import { Activity, BarChart3, Clock, History, Settings, Shield, TrendingUp, UserPlus, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { useRecentChanges } from '../hooks/useUserHistory';
import { useAllUsers } from '../hooks/useUserPermissions';
import { useAllRoles } from '../hooks/useRoleManagement';
import { Badge } from "@/core/ui/library/badge";
import { Skeleton } from "@/core/ui/library/skeleton";
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const RecentChangesTab = () => {
  const { data: changes, isLoading } = useRecentChanges(30);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header da aba */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
          <History className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Hist�rico de Altera��es</h2>
          <p className="text-muted-foreground">�ltimas 30 mudan�as no sistema</p>
        </div>
      </div>

      {/* Timeline de mudan�as */}
      {changes && changes.length > 0 ? (
        <div className="space-y-3">
          {changes.map((change: unknown) => (
            <Card key={change.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {/* Avatar do usu�rio */}
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-semibold text-sm">
                      {change.user?.first_name?.[0] || 'U'}
                    </span>
                  </div>

                  {/* Conte�do */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-sm font-medium">
                        {change.user?.first_name} {change.user?.last_name}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {change.action}
                      </Badge>
                    </div>
                    
                    {change.field_changed && (
                      <p className="text-sm text-muted-foreground mb-2">
                        <span className="font-medium">{change.field_changed}:</span>{' '}
                        <span className="line-through opacity-60">{change.old_value}</span>
                        {' ? '}
                        <span className="text-green-600 font-medium">{change.new_value}</span>
                      </p>
                    )}
                    
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        Por: {change.changed_by_user?.first_name} {change.changed_by_user?.last_name}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(new Date(change.created_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="h-16 w-16 rounded-full bg-muted/50 dark:bg-muted/30 flex items-center justify-center mb-4">
              <History className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-muted-foreground text-center">
              Nenhuma mudan�a registrada ainda
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

const OverviewTab = () => {
  const { data: users, isLoading: usersLoading } = useAllUsers();
  const { data: roles, isLoading: rolesLoading } = useAllRoles();

  const totalUsers = users?.length || 0;
  const activeUsers = users?.filter(u => u.is_active !== false && u.status === 'approved').length || 0;
  const pendingUsers = users?.filter(u => u.status === 'pending').length || 0;
  const customRoles = roles?.filter(r => !r.is_system).length || 0;

  const isLoading = usersLoading || rolesLoading;

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 p-8 text-white">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2">Gest�o de Usu�rios e Permiss�es</h1>
          <p className="text-blue-100 text-lg mb-6">
            Sistema completo de gerenciamento com n�veis hier�rquicos e audit log
          </p>
          <div className="flex flex-wrap gap-3">
            <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30">
              Sistema de N�veis 0-7
            </Badge>
            <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30">
              Roles Customizados
            </Badge>
            <Badge className="bg-white/20 hover:bg-white/30 text-white border-white/30">
              Audit Log Completo
            </Badge>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-t-4 border-t-blue-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="h-12 w-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold text-blue-600">{totalUsers}</div>
              )}
            </div>
            <h3 className="font-semibold text-sm text-muted-foreground">Total de Usu�rios</h3>
            <p className="text-xs text-muted-foreground mt-1">Registrados no sistema</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-green-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="h-12 w-12 rounded-xl bg-green-100 flex items-center justify-center">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold text-green-600">{activeUsers}</div>
              )}
            </div>
            <h3 className="font-semibold text-sm text-muted-foreground">Usu�rios Ativos</h3>
            <p className="text-xs text-muted-foreground mt-1">Aprovados e ativos</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-orange-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center">
                <UserPlus className="h-6 w-6 text-orange-600" />
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold text-orange-600">{pendingUsers}</div>
              )}
            </div>
            <h3 className="font-semibold text-sm text-muted-foreground">Pendentes</h3>
            <p className="text-xs text-muted-foreground mt-1">Aguardando aprova��o</p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-purple-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="h-12 w-12 rounded-xl bg-purple-100 flex items-center justify-center">
                <Shield className="h-6 w-6 text-purple-600" />
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="text-3xl font-bold text-purple-600">{customRoles}</div>
              )}
            </div>
            <h3 className="font-semibold text-sm text-muted-foreground">Roles Customizados</h3>
            <p className="text-xs text-muted-foreground mt-1">Fun��es criadas</p>
          </CardContent>
        </Card>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center">
                <Users className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle>Gest�o de Usu�rios</CardTitle>
                <CardDescription>Controle total dos perfis</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                Edi��o completa de perfis e avatares
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                Controle de permiss�es individuais
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                Aprova��o e gest�o de novos usu�rios
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle>Roles e Fun��es</CardTitle>
                <CardDescription>Personalize acessos</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-purple-500"></div>
                Cria��o de roles customizados
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-purple-500"></div>
                N�veis hier�rquicos (0-7)
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-purple-500"></div>
                Clonagem de roles existentes
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                <History className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle>Audit Log</CardTitle>
                <CardDescription>Rastreamento completo</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-green-500"></div>
                Hist�rico de todas as mudan�as
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-green-500"></div>
                Rastreamento de quem fez cada a��o
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-green-500"></div>
                Timeline detalhada de altera��es
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle>Sistema de N�veis</CardTitle>
                <CardDescription>Hierarquia inteligente</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-orange-500"></div>
                8 n�veis hier�rquicos (0-7)
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-orange-500"></div>
                Permiss�es granulares por n�vel
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-orange-500"></div>
                Override manual por usu�rio
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const UserManagement = () => {
  return (
    <PermissionGuard requiredRole="admin">
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Gest�o de Usu�rios e Permiss�es
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Sistema completo de gerenciamento de usu�rios, roles, permiss�es e n�veis de acesso
            </p>
          </div>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
          <Tabs defaultValue="overview" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-5 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
              <TabsTrigger 
                value="overview" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <BarChart3 className="h-3 w-3" />
                <span className="hidden sm:inline">Vis�o Geral</span>
                <span className="sm:hidden">Geral</span>
              </TabsTrigger>
              <TabsTrigger 
                value="users" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Users className="h-3 w-3" />
                <span className="hidden sm:inline">Usu�rios</span>
                <span className="sm:hidden">Users</span>
              </TabsTrigger>
              <TabsTrigger 
                value="roles" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Shield className="h-3 w-3" />
                <span className="hidden sm:inline">Roles</span>
                <span className="sm:hidden">Roles</span>
              </TabsTrigger>
              <TabsTrigger 
                value="access" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Settings className="h-3 w-3" />
                <span className="hidden sm:inline">Acessos</span>
                <span className="sm:hidden">Acessos</span>
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <History className="h-3 w-3" />
                <span className="hidden sm:inline">Hist�rico</span>
                <span className="sm:hidden">Log</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-0 flex-1 min-h-0 overflow-auto">
              <div className="space-y-4">
                <OverviewTab />
              </div>
            </TabsContent>

            <TabsContent value="users" className="mt-0 flex-1 min-h-0 overflow-auto">
              <UserPermissionsPanel />
            </TabsContent>

            <TabsContent value="roles" className="mt-0 flex-1 min-h-0 overflow-auto">
              <RoleManagementPanel />
            </TabsContent>

            <TabsContent value="access" className="mt-0 flex-1 min-h-0 overflow-auto">
              <AccessConfigurationTab />
            </TabsContent>

            <TabsContent value="history" className="mt-0 flex-1 min-h-0 overflow-auto">
              <div className="space-y-4">
                <RecentChangesTab />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </PermissionGuard>
  );
};

export default UserManagement;

