// @ts-nocheck
import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { useAllUsers, usePendingUsers, useUpdateUserPermissions, useUserPermissions } from '../hooks/useUserPermissions';
import { useUpdateUserProfile } from '../hooks/useUserProfileManagement';
import { PendingUsersPanel } from './PendingUsersPanel';
import { UserEditModal } from './UserEditModal';
import { Skeleton } from "@/core/ui/library/skeleton";
import { Activity, ChevronDown, ChevronUp, DollarSign, Edit, Eye, FileText, Filter, Grid3x3, Import, Key, List, Loader2, Megaphone, Search, Shield, SortAsc, SortDesc, UserCheck, UserPlus, UserX, Users, X } from 'lucide-react';
import type { UserRole } from '../hooks/useUserRole';
import { supabase } from '@/core/lib/supabase';
import { useToast } from '@/core/ui/library/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/core/ui/library/alert-dialog";

const roleLabels: Record<string, string> = {
  superadmin: '???? Super Admin',
  admin: '?? Administrador',
  supervisor: 'Supervisor', 
  vendedor: 'Vendedor',
  marketing: 'Marketing',
  parceiro: 'Parceiro',
  indicador: 'Indicador'
};

const roleColors: Record<string, string> = {
  superadmin: 'bg-purple-600 text-white border-purple-700',
  admin: 'bg-red-100 text-red-800 border-red-200',
  supervisor: 'bg-blue-100 text-blue-800 border-blue-200',
  vendedor: 'bg-green-100 text-green-800 border-green-200',
  marketing: 'bg-pink-100 text-pink-800 border-pink-200',
  parceiro: 'bg-purple-100 text-purple-800 border-purple-200',
  indicador: 'bg-orange-100 text-orange-800 border-orange-200'
};

const statusColors: Record<string, string> = {
  approved: 'bg-green-100 text-green-800 border-green-200',
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  rejected: 'bg-red-100 text-red-800 border-red-200'
};

const statusLabels: Record<string, string> = {
  approved: 'Aprovado',
  pending: 'Pendente', 
  rejected: 'Rejeitado'
};

const roleColorMap: Record<string, string> = {
  superadmin: '#9333EA',
  admin: '#EF4444',
  supervisor: '#3B82F6',
  vendedor: '#10B981',
  marketing: '#EC4899',
  parceiro: '#8B5CF6',
  indicador: '#F59E0B'
};

export const UserPermissionsPanel: React.FC = () => {
  const { data: users, isLoading } = useAllUsers();
  const { data: pendingUsers } = usePendingUsers();
  const { data: currentUserPermissions } = useUserPermissions();
  const updatePermissions = useUpdateUserPermissions();
  const updateProfile = useUpdateUserProfile();
  const [updatingUsers, setUpdatingUsers] = useState<Set<string>>(new Set());
  const [selectedUser, setSelectedUser] = useState<unknown>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  
  // Estados de filtro e busca
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'created_at'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'compact' | 'expanded'>('compact');
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  
  const isSuperAdmin = currentUserPermissions?.role === 'superadmin';

  const { toast } = useToast();
  const [resendingUsers, setResendingUsers] = useState<Set<string>>(new Set());

  const handleEditUser = (user: unknown) => {
    setSelectedUser(user);
    setEditModalOpen(true);
  };

  const handleResendTempPassword = async (user: { id: string; email?: string | null }) => {
    if (!user.email) return;
    setResendingUsers(prev => new Set(prev).add(user.id));
    try {
      const { error } = await supabase.functions.invoke('reset-password-temp', {
        body: { email: user.email },
      });
      if (error) throw error;
      toast({
        title: 'Senha temporária enviada',
        description: `Uma nova senha foi enviada para ${user.email}.`,
      });
    } catch (err: any) {
      console.error('[UserPermissionsPanel] resend temp password failed:', err);
      toast({
        title: 'Erro ao reenviar senha',
        description: err?.message || 'Tente novamente em instantes.',
        variant: 'destructive',
      });
    } finally {
      setResendingUsers(prev => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
    }
  };

  const toggleCardExpansion = (userId: string) => {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      setUpdatingUsers(prev => new Set([...prev, userId]));
      await updatePermissions.mutateAsync({ 
        userId, 
        updates: { role: newRole } 
      });
    } catch (error) {
      console.error('Error updating role:', error);
    } finally {
      setUpdatingUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  // ?? IMPORTANTE: useMemo DEVE vir ANTES de qualquer early return
  // para respeitar as Rules of Hooks do React
  const filteredAndSortedUsers = useMemo(() => {
    let filtered = users?.filter(user => user.status === 'approved') || [];

    // Busca
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        user.first_name?.toLowerCase().includes(search) ||
        user.last_name?.toLowerCase().includes(search) ||
        user.email?.toLowerCase().includes(search)
      );
    }

    // Filtro por role
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }

    // Filtro por status ativo/inativo
    if (statusFilter === 'active') {
      filtered = filtered.filter(user => user.is_active !== false);
    } else if (statusFilter === 'inactive') {
      filtered = filtered.filter(user => user.is_active === false);
    }

    // Ordena��o
    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'name':
          const nameA = `${a.first_name} ${a.last_name}`.toLowerCase();
          const nameB = `${b.first_name} ${b.last_name}`.toLowerCase();
          comparison = nameA.localeCompare(nameB);
          break;
        case 'email':
          comparison = (a.email || '').localeCompare(b.email || '');
          break;
        case 'created_at':
          comparison = new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [users, searchTerm, roleFilter, statusFilter, sortBy, sortOrder]);

  const approvedUsers = filteredAndSortedUsers;
  const pendingCount = pendingUsers?.length || 0;
  const activeCount = users?.filter(u => u.is_active !== false && u.status === 'approved').length || 0;
  const inactiveCount = users?.filter(u => u.is_active === false || u.status === 'rejected').length || 0;
  const totalUsers = users?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
          <Users className="h-7 w-7 text-white" />
        </div>
        <div>
          <h2 className="text-3xl font-bold">Gest�o de Usu�rios</h2>
          <p className="text-muted-foreground">Gerencie perfis, permiss�es e acessos</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-t-4 border-t-blue-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold text-blue-600">{totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-green-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Ativos</p>
                <p className="text-2xl font-bold text-green-600">{activeCount}</p>
              </div>
              <Activity className="h-8 w-8 text-green-500/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-orange-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pendentes</p>
                <p className="text-2xl font-bold text-orange-600">{pendingCount}</p>
              </div>
              <UserPlus className="h-8 w-8 text-orange-500/20" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-gray-500">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Inativos</p>
                <p className="text-2xl font-bold text-muted-foreground dark:text-muted-foreground/80">{inactiveCount}</p>
              </div>
              <UserX className="h-8 w-8 text-gray-500/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
        <CardContent className="flex items-center gap-3 p-4">
          <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
          <Shield className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <h4 className="font-semibold text-green-800">Sistema Seguro Ativo</h4>
            <p className="text-sm text-green-600">
              Pol�ticas RLS aplicadas. Apenas administradores podem alterar pap�is e status de usu�rios.
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue={pendingCount > 0 ? "pending" : "approved"} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pending" className="relative">
            Usu�rios Pendentes
            {pendingCount > 0 && (
              <Badge className="ml-2 bg-yellow-500 text-white">{pendingCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">
            Usu�rios Aprovados
            {approvedUsers.length > 0 && (
              <Badge className="ml-2 bg-green-100 text-green-800">{approvedUsers.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4">
          <PendingUsersPanel />
        </TabsContent>

        <TabsContent value="approved" className="space-y-6">
          {/* Barra de Busca, Filtros e Ordena��o - Design Premium */}
          <Card className="border-0 shadow-lg bg-gradient-to-br from-white via-gray-50 to-blue-50/30">
            <CardContent className="p-6">
              <div className="space-y-5">
                {/* Linha 1: Busca e View Mode */}
                <div className="flex gap-4 items-center">
                  <div className="relative flex-1">
                    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                      <Search className="h-5 w-5 text-blue-500" />
                    </div>
                    <Input
                      placeholder="?? Pesquisar usu�rios por nome ou email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-12 h-12 text-base border-2 border-border/60 dark:border-border/40 focus:border-blue-400 rounded-xl shadow-sm transition-all duration-200 bg-background dark:bg-background"
                    />
                  </div>

                  <div className="flex items-center gap-1 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-1.5 shadow-sm">
                    <Button
                      variant={viewMode === 'compact' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('compact')}
                      title="Visualiza��o em Grid"
                      className={`h-9 px-4 rounded-lg transition-all duration-200 ${
                        viewMode === 'compact' 
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' 
                          : 'hover:bg-blue-100'
                      }`}
                    >
                      <Grid3x3 className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Grid</span>
                    </Button>
                    <Button
                      variant={viewMode === 'expanded' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('expanded')}
                      title="Visualiza��o em Lista"
                      className={`h-9 px-4 rounded-lg transition-all duration-200 ${
                        viewMode === 'expanded' 
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' 
                          : 'hover:bg-blue-100'
                      }`}
                    >
                      <List className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Lista</span>
                    </Button>
                  </div>
                </div>

                {/* Linha 2: Filtros e Ordena��o com Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="bg-background dark:bg-background rounded-lg border-2 border-purple-200 hover:border-purple-400 transition-colors shadow-sm">
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                      <SelectTrigger className="h-11 border-0 focus:ring-0">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-purple-600" />
                          <SelectValue placeholder="Papel" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          <span className="font-medium">Todos os pap�is</span>
                        </SelectItem>
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-background dark:bg-background rounded-lg border-2 border-green-200 hover:border-green-400 transition-colors shadow-sm">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-11 border-0 focus:ring-0">
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-green-600" />
                          <SelectValue placeholder="Status" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          <span className="font-medium">Todos os status</span>
                        </SelectItem>
                        <SelectItem value="active">? Apenas Ativos</SelectItem>
                        <SelectItem value="inactive">? Apenas Inativos</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-background dark:bg-background rounded-lg border-2 border-orange-200 hover:border-orange-400 transition-colors shadow-sm">
                    <Select value={sortBy} onValueChange={(value: unknown) => setSortBy(value)}>
                      <SelectTrigger className="h-11 border-0 focus:ring-0">
                        <div className="flex items-center gap-2">
                          <SortAsc className="h-4 w-4 text-orange-600" />
                          <SelectValue placeholder="Ordenar" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">?? Nome</SelectItem>
                        <SelectItem value="email">?? Email</SelectItem>
                        <SelectItem value="created_at">?? Data de Cria��o</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    className="h-11 bg-background dark:bg-background border-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50 rounded-lg transition-all shadow-sm"
                  >
                    {sortOrder === 'asc' ? (
                      <>
                        <SortAsc className="h-4 w-4 mr-2 text-blue-600" />
                        <span className="font-medium">A ? Z</span>
                      </>
                    ) : (
                      <>
                        <SortDesc className="h-4 w-4 mr-2 text-blue-600" />
                        <span className="font-medium">Z ? A</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Linha 3: Contador e Limpar Filtros */}
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md">
                      <Users className="h-4 w-4 text-white" />
                    </div>
                    <span className="text-sm font-medium text-foreground dark:text-foreground">
                      <span className="text-lg font-bold text-blue-600">{approvedUsers.length}</span>
                      {' '}usu�rio{approvedUsers.length !== 1 ? 's' : ''} {searchTerm || roleFilter !== 'all' || statusFilter !== 'all' ? 'encontrado' : 'aprovado'}{approvedUsers.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {(searchTerm || roleFilter !== 'all' || statusFilter !== 'all') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('');
                        setRoleFilter('all');
                        setStatusFilter('all');
                      }}
                      className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg"
                    >
                      <X className="h-4 w-4" />
                      Limpar Filtros
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {approvedUsers.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-16 w-16 text-gray-400 mb-4" />
                <p className="text-muted-foreground">Nenhum usu�rio aprovado encontrado</p>
              </CardContent>
            </Card>
          ) : viewMode === 'compact' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {approvedUsers.map((user: unknown) => {
              const userRole = user.role || 'vendedor';
              const userStatus = user.status || 'approved';
              const isUpdating = updatingUsers.has(user.id);
                const isExpanded = expandedCards.has(user.id);

                return (
                  <Card 
                    key={user.id} 
                    className="group relative overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border-0 bg-gradient-to-br from-white to-gray-50"
                  >
                    {/* Borda superior colorida com gradiente */}
                    <div 
                      className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r"
                      style={{ 
                        backgroundImage: `linear-gradient(to right, ${roleColorMap[userRole]}, ${roleColorMap[userRole]}dd)` 
                      }}
                    />
                    
                    <CardHeader className="p-5 pb-4">
                      <div className="flex items-start gap-4">
                        <div className="relative">
                          <div 
                            className="h-14 w-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg ring-2 ring-white ring-offset-2 transition-transform group-hover:scale-105"
                            style={{
                              background: `linear-gradient(135deg, ${roleColorMap[userRole]}, ${roleColorMap[userRole]}cc)`
                            }}
                          >
                          {user.first_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                          </div>
                          {user.is_active !== false && (
                            <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-green-500 rounded-full border-3 border-white shadow-md animate-pulse"></div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-bold truncate text-foreground dark:text-foreground mb-0.5">
                            {user.first_name} {user.last_name}
                          </h3>
                          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate mb-2">{user.email}</p>
                          
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge 
                              className={`${roleColors[userRole] || roleColors.vendedor} text-xs font-semibold shadow-sm`}
                            >
                              {roleLabels[userRole] || 'Vendedor'}
                            </Badge>
                            {user.is_active === false && (
                              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs">
                                ?? Inativo
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    
                    {isExpanded && (
                      <CardContent className="px-5 pb-4 pt-0">
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-3 border border-blue-100 shadow-inner">
                          <div className="grid grid-cols-2 gap-3">
                            <div className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                              user.can_access_crm ? 'bg-green-100 text-green-700' : 'bg-muted/50 dark:bg-muted/30 text-gray-400'
                            }`}>
                              <Users className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="text-xs font-medium">CRM</span>
                            </div>
                            <div className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                              user.can_see_financial ? 'bg-green-100 text-green-700' : 'bg-muted/50 dark:bg-muted/30 text-gray-400'
                            }`}>
                              <DollarSign className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="text-xs font-medium">Financeiro</span>
                            </div>
                            <div className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                              user.can_see_reports ? 'bg-green-100 text-green-700' : 'bg-muted/50 dark:bg-muted/30 text-gray-400'
                            }`}>
                              <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="text-xs font-medium">Relat�rios</span>
                            </div>
                            <div className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                              user.can_mass_whatsapp ? 'bg-green-100 text-green-700' : 'bg-muted/50 dark:bg-muted/30 text-gray-400'
                            }`}>
                              <Megaphone className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="text-xs font-medium">WhatsApp</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    )}

                    <div className="px-5 pb-5 flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="flex-1 h-9 font-medium border-2 hover:border-blue-400 hover:bg-blue-50 rounded-lg transition-all"
                        onClick={() => handleEditUser(user)}
                        disabled={isUpdating}
                      >
                        {isUpdating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Edit className="h-3.5 w-3.5 mr-1.5" />
                            Editar
                          </>
                        )}
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            title="Reenviar senha temporária por email"
                            className="h-9 w-9 p-0 hover:bg-amber-100 rounded-lg transition-colors"
                            disabled={resendingUsers.has(user.id) || !user.email}
                          >
                            {resendingUsers.has(user.id) ? (
                              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                            ) : (
                              <Key className="h-4 w-4 text-amber-600" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Reenviar senha temporária?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Isso vai <strong>invalidar a senha atual</strong> de{' '}
                              <strong>{user.email}</strong> e enviar uma nova senha temporária
                              por email. O usuário não conseguirá mais entrar com a senha antiga
                              até acessar o email e trocar a senha. Deseja continuar?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleResendTempPassword(user)}>
                              Sim, reenviar senha
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-9 w-9 p-0 hover:bg-blue-100 rounded-lg transition-colors"
                        onClick={() => toggleCardExpansion(user.id)}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-blue-600" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-blue-600" />
                        )}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-6">
              {approvedUsers.map((user: unknown) => {
                const userRole = user.role || 'vendedor';
                const userStatus = user.status || 'approved';
                const isUpdating = updatingUsers.has(user.id);

                return (
                  <Card 
                    key={user.id} 
                    className="group relative overflow-hidden hover:shadow-2xl transition-all duration-300 border-0"
                  >
                    {/* Borda lateral colorida com gradiente */}
                    <div 
                      className="absolute top-0 left-0 bottom-0 w-2 transition-all duration-300 group-hover:w-3"
                      style={{ 
                        background: `linear-gradient(to bottom, ${roleColorMap[userRole]}, ${roleColorMap[userRole]}cc)` 
                      }}
                    />
                    
                    <CardHeader className="bg-gradient-to-r from-gray-50 via-background dark:via-background to-blue-50/20 pl-8">
                      <div className="flex items-start justify-between gap-6">
                        <div className="flex items-center gap-5">
                          <div className="relative">
                            <div 
                              className="h-20 w-20 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-xl ring-4 ring-white ring-offset-2 transition-transform group-hover:scale-105"
                              style={{
                                background: `linear-gradient(135deg, ${roleColorMap[userRole]}, ${roleColorMap[userRole]}cc)`
                              }}
                            >
                              {user.first_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                            </div>
                            {user.is_active !== false && (
                              <div className="absolute -bottom-1 -right-1 h-6 w-6 bg-green-500 rounded-full border-3 border-white shadow-lg">
                                <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></div>
                              </div>
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center gap-3 flex-wrap mb-2">
                              <h3 className="text-xl font-bold text-foreground dark:text-foreground">
                                {user.first_name} {user.last_name}
                              </h3>
                              <Badge 
                                className={`${roleColors[userRole] || roleColors.vendedor} text-sm font-semibold shadow-md px-3 py-1`}
                              >
                                {roleLabels[userRole] || 'Vendedor'}
                              </Badge>
                              <Badge className={`${statusColors[userStatus] || statusColors.approved} text-sm shadow-md px-3 py-1`}>
                                {statusLabels[userStatus] || 'Aprovado'}
                              </Badge>
                              {user.is_active === false && (
                                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 text-sm">
                                  ?? Inativo
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground dark:text-muted-foreground/80">
                              <span className="text-sm font-medium">??</span>
                              <p className="text-sm">{user.email}</p>
                            </div>
                          </div>
                        </div>
                        
                        <Button 
                          variant="outline" 
                          className="h-11 px-6 font-medium border-2 border-blue-300 hover:border-blue-500 hover:bg-blue-50 bg-background dark:bg-background rounded-xl transition-all shadow-sm hover:shadow-md"
                          disabled={isUpdating}
                          onClick={() => handleEditUser(user)}
                        >
                          {isUpdating ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <>
                              <Edit className="h-4 w-4 mr-2" />
                              <span>Editar Perfil</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="pt-6 pl-8 space-y-6">
                      {/* Se��o de Papel/Role */}
                      <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-5 border-2 border-purple-100 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-md">
                              <Shield className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-foreground dark:text-foreground">Papel e Permiss�es</h4>
                              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Configure o n�vel de acesso do usu�rio</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                            <label className="text-sm font-semibold text-foreground dark:text-foreground">Papel Atual:</label>
                          <Select
                            value={userRole}
                            onValueChange={(newRole) => handleRoleChange(user.id, newRole as UserRole)}
                            disabled={isUpdating || (userRole === 'superadmin' && !isSuperAdmin)}
                          >
                              <SelectTrigger className="w-48 h-10 bg-background dark:bg-background border-2 border-purple-200 hover:border-purple-400 rounded-lg font-medium">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(roleLabels)
                                .filter(([value]) => {
                                  if (value === 'superadmin') return isSuperAdmin;
                                  if (userRole === 'superadmin' && !isSuperAdmin) return false;
                                  return true;
                                })
                                .map(([value, label]) => (
                                  <SelectItem key={value} value={value}>
                                    {label}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        </div>

                        {/* Grid de Permiss�es Modernizado */}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.can_access_crm 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.can_access_crm ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <Users className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">CRM</span>
                            </div>
                            <Badge 
                              variant={user.can_access_crm ? "default" : "secondary"} 
                              className={`${user.can_access_crm ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.can_access_crm ? "?" : "?"}
                            </Badge>
                          </div>

                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.can_see_financial 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.can_see_financial ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <DollarSign className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">Financeiro</span>
                            </div>
                            <Badge 
                              variant={user.can_see_financial ? "default" : "secondary"} 
                              className={`${user.can_see_financial ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.can_see_financial ? "?" : "?"}
                            </Badge>
                          </div>

                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.can_see_reports 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.can_see_reports ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <FileText className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">Relat�rios</span>
                            </div>
                            <Badge 
                              variant={user.can_see_reports ? "default" : "secondary"} 
                              className={`${user.can_see_reports ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.can_see_reports ? "?" : "?"}
                            </Badge>
                          </div>

                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.can_mass_whatsapp 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.can_mass_whatsapp ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <Megaphone className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">WhatsApp</span>
                      </div>
                            <Badge 
                              variant={user.can_mass_whatsapp ? "default" : "secondary"} 
                              className={`${user.can_mass_whatsapp ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.can_mass_whatsapp ? "?" : "?"}
                            </Badge>
                    </div>

                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.can_import_leads 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.can_import_leads ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <Import className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">Importar</span>
                            </div>
                            <Badge 
                              variant={user.can_import_leads ? "default" : "secondary"} 
                              className={`${user.can_import_leads ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.can_import_leads ? "?" : "?"}
                            </Badge>
                          </div>

                          <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                            user.is_active !== false 
                              ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300 shadow-sm' 
                              : 'bg-background dark:bg-background border-gray-200'
                          }`}>
                            <div className="flex items-center gap-3">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                user.is_active !== false ? 'bg-green-500' : 'bg-gray-300'
                              }`}>
                                <UserCheck className="h-4 w-4 text-white" />
                              </div>
                              <span className="text-sm font-semibold text-foreground dark:text-foreground">Ativo</span>
                            </div>
                            <Badge 
                              variant={user.is_active !== false ? "default" : "secondary"} 
                              className={`${user.is_active !== false ? 'bg-green-600' : 'bg-gray-400'} text-xs font-bold`}
                            >
                              {user.is_active !== false ? "?" : "?"}
                            </Badge>
                          </div>
                        </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de Edi��o */}
      <UserEditModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        user={selectedUser}
      />
    </div>
  );
};
