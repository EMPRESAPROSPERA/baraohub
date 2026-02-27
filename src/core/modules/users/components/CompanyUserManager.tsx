import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/core/ui/library/dialog";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/core/lib/supabase";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMultipleFilters } from "@/core/hooks/useOptimizedFilter";
import { 
  AlertTriangle, 
  Building, 
  CheckCircle, 
  Edit, 
  Search, 
  Shield,
  UserCheck,
  UserX,
  Users
} from "lucide-react";

interface UserProfile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  company_id?: string;
  created_at: string;
  companies?: {
    id: string;
    name: string;
    code: string;
  };
}

interface Company {
  id: string;
  name: string;
  code: string;
}

const CompanyUserManager = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedRole, setSelectedRole] = useState("");

  // Fetch all users with company information
  const { data: users, isLoading: loadingUsers, refetch: refetchUsers } = useQuery<UserProfile[]>({
    queryKey: ['company-users', searchTerm, statusFilter, companyFilter],
    queryFn: async () => {
      let query = supabase
        .schema('core')
        .from('vw_core_profiles')
        .select(`
          *,
          companies:company_id (id, name, code)
        `)
        .order('created_at', { ascending: false });

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
      }

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter as 'approved' | 'pending' | 'rejected');
      }

      if (companyFilter !== 'all') {
        query = query.eq('hub_company_id', companyFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch companies
  const { data: companies } = useQuery<Company[]>({
    queryKey: ['companies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .schema('core')
        .from('vw_core_companies')
        .select('*')
        .order('name');
      if (error) throw error;
      return data || [];
    }
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, updates }: { userId: string; updates: unknown }) => {
      const { error } = await supabase
        .schema('core')
        .from('vw_core_profiles')
        .update(updates)
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Usuário atualizado",
        description: "As informações do usuário foram atualizadas com sucesso.",
      });
      setEditingUser(null);
      queryClient.invalidateQueries({ queryKey: ['company-users'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar usuário",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleUpdateUser = () => {
    if (!editingUser || !selectedCompany || !selectedRole) {
      toast({
        title: "Campos obrigatórios",
        description: "Selecione uma empresa e um papel para o usuário.",
        variant: "destructive",
      });
      return;
    }

    updateUserMutation.mutate({
      userId: editingUser.user_id,
      updates: {
        company_id: selectedCompany,
        role: selectedRole,
        status: 'approved'
      }
    });
  };

  const handleApproveUser = (userId: string, companyId: string) => {
    updateUserMutation.mutate({
      userId,
      updates: {
        status: 'approved',
        company_id: companyId,
        approved_at: new Date().toISOString()
      }
    });
  };

  const handleRejectUser = (userId: string) => {
    updateUserMutation.mutate({
      userId,
      updates: {
        status: 'rejected'
      }
    });
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'approved': return 'default';
      case 'pending': return 'secondary';
      case 'rejected': return 'destructive';
      default: return 'outline';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'approved': return 'Aprovado';
      case 'pending': return 'Pendente';
      case 'rejected': return 'Rejeitado';
      default: return status;
    }
  };

  const getRoleLabel = (role: string) => {
    const roleLabels: { [key: string]: string } = {
      'colaborador': 'Colaborador',
      'gerente_logistica': 'Gerente de Logística',
      'gerente_producao': 'Gerente de Produção',
      'gerente_marketing': 'Gerente de Marketing',
      'gerente_financeiro': 'Gerente Financeiro',
      'gerente_comercial': 'Gerente Comercial',
      'gerente_rh': 'Gerente de RH',
      'gerente_geral': 'Gerente Geral',
      'admin_grupo': 'Admin do Grupo',
      'superadmin': 'Super Admin'
    };
    return roleLabels[role] || role;
  };

  // Filtros memoizados
  const filteredUsers = useMultipleFilters(users || [], {
    withoutCompany: (user) => !user.company_id,
    approved: (user) => user.status === 'approved',
    pending: (user) => user.status === 'pending'
  });

  const usersWithoutCompany = filteredUsers.withoutCompany || [];
  const approvedUsers = filteredUsers.approved || [];
  const pendingUsers = filteredUsers.pending || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" />
            Gerenciamento de Usuários por Empresa
          </h2>
          <p className="text-muted-foreground">
            Controle de acesso e vinculação de usuários às empresas
          </p>
        </div>
        <Button variant="outline" onClick={() => refetchUsers()}>
          <Search className="h-4 w-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Usuários registrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários Aprovados</CardTitle>
            <UserCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{approvedUsers.length}</div>
            <p className="text-xs text-muted-foreground">
              Com acesso ao sistema
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aguardando Aprovação</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{pendingUsers.length}</div>
            <p className="text-xs text-muted-foreground">
              Necessitam revisão
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sem Empresa</CardTitle>
            <Building className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{usersWithoutCompany.length}</div>
            <p className="text-xs text-muted-foreground">
              Precisam ser vinculados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Buscar Usuário</Label>
              <Input
                id="search"
                placeholder="Nome ou email"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status-filter">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="approved">Aprovados</SelectItem>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="rejected">Rejeitados</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company-filter">Empresa</Label>
              <Select value={companyFilter} onValueChange={setCompanyFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {companies?.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Usuários</CardTitle>
          <CardDescription>
            Gerencie o acesso e vinculação de usuários às empresas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingUsers ? (
            <div className="text-center py-8">Carregando usuários...</div>
          ) : users?.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Nenhum usuário encontrado</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Papel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id} className={user.status === 'pending' ? 'bg-yellow-50 dark:bg-yellow-950/10' : ''}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{user.name}</div>
                        <div className="text-sm text-muted-foreground">{user.email}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.companies ? (
                        <div>
                          <Badge variant="secondary">{user.companies.name}</Badge>
                          <div className="text-xs text-muted-foreground mt-1">
                            {user.companies.code}
                          </div>
                        </div>
                      ) : (
                        <Badge variant="destructive">Não vinculado</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{getRoleLabel(user.role)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(user.status)}>
                        {getStatusLabel(user.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(user.created_at).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingUser(user);
                                setSelectedCompany(user.company_id || "");
                                setSelectedRole(user.role);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Editar Usuário</DialogTitle>
                              <DialogDescription>
                                Vincule o usuário a uma empresa e defina seu papel
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <Label>Usuário</Label>
                                <p className="font-semibold">{editingUser?.name}</p>
                                <p className="text-sm text-muted-foreground">{editingUser?.email}</p>
                              </div>

                              <div className="space-y-2">
                                <Label htmlFor="edit-company">Empresa</Label>
                                <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecione uma empresa" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {companies?.map((company) => (
                                      <SelectItem key={company.id} value={company.id}>
                                        {company.name} ({company.code})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="space-y-2">
                                <Label htmlFor="edit-role">Papel</Label>
                                <Select value={selectedRole} onValueChange={setSelectedRole}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecione um papel" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="colaborador">Colaborador</SelectItem>
                                    <SelectItem value="gerente_logistica">Gerente de Logística</SelectItem>
                                    <SelectItem value="gerente_producao">Gerente de Produção</SelectItem>
                                    <SelectItem value="gerente_marketing">Gerente de Marketing</SelectItem>
                                    <SelectItem value="gerente_financeiro">Gerente Financeiro</SelectItem>
                                    <SelectItem value="gerente_comercial">Gerente Comercial</SelectItem>
                                    <SelectItem value="gerente_rh">Gerente de RH</SelectItem>
                                    <SelectItem value="gerente_geral">Gerente Geral</SelectItem>
                                    <SelectItem value="admin_grupo">Admin do Grupo</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="flex justify-end space-x-2">
                                <Button variant="outline" onClick={() => setEditingUser(null)}>
                                  Cancelar
                                </Button>
                                <Button onClick={handleUpdateUser} disabled={updateUserMutation.isPending}>
                                  {updateUserMutation.isPending ? "Salvando..." : "Salvar"}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>

                        {user.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleApproveUser(user.user_id, user.company_id || "")}
                              disabled={!user.company_id}
                            >
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRejectUser(user.user_id)}
                            >
                              <UserX className="h-4 w-4 text-red-500" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CompanyUserManager;