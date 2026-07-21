import { useEffect, useState } from "react";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Archive, ArrowLeft, Building2, CheckCircle, Clock, Edit, KeyRound, Lock, Plus, Trash2, UserCheck, Users } from "lucide-react";
import { TalentPool } from "@/modules/gestao/rh/nicho/madereira/components/TalentPool";
import { InterviewManager } from "@/modules/gestao/rh/nicho/madereira/components/InterviewManager";
import { SelectionProcess } from "@/modules/gestao/rh/nicho/madereira/components/SelectionProcess";
import { HRReports } from "@/modules/gestao/rh/nicho/madereira/components/HRReports";
import { InterviewPipeline } from "@/modules/gestao/rh/nicho/madereira/components/InterviewPipeline";
import { EmployeeForm } from "@/modules/gestao/rh/nicho/madereira/components/EmployeeForm";
import { EmployeeDetails } from "@/modules/gestao/rh/nicho/madereira/components/EmployeeDetails";
import { CredentialsMonitorPanel } from "@/modules/gestao/rh/nicho/madereira/components/CredentialsMonitorPanel";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface TimeTrackingForm {
  user_id: string;
  date: string;
  check_in_time?: string;
  check_out_time?: string;
  break_start_time?: string;
  break_end_time?: string;
  status: string;
  notes?: string;
}

interface TimeRecordWithProfile {
  break_end_time: string | null;
  break_start_time: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  hub_company_id: string;
  created_at: string;
  date: string;
  id: string;
  notes: string | null;
  overtime_hours: number;
  status: string;
  total_hours: number | null;
  user_id: string;
  profiles?: {
    user_id: string;
    name: string;
    email: string;
  };
}

const RH = () => {
  const navigate = useNavigate();
  const { register, handleSubmit, reset, watch } = useForm<TimeTrackingForm>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState<'list' | 'form' | 'details'>('list');
  const [selectedEmployee, setSelectedEmployee] = useState<unknown>(null);
  
  // Get effective company ID for proper scoping
  const companyScope = useCompanyScope();

  // Tema por empresa: verde Madeireira / azul Móveis
  const companyCodeUpper = (companyScope.data.companyCode || '').toUpperCase();
  const isMoveis = companyCodeUpper.includes('MOV');
  const accentGradient = isMoveis
    ? 'from-blue-500 to-blue-600'
    : 'from-green-500 to-emerald-600';
  const companyBadgeLabel = isMoveis ? 'Móveis' : 'Madeireira';
  const companyBadgeClass = isMoveis
    ? 'bg-blue-100 text-blue-700 border-blue-200'
    : 'bg-green-100 text-green-700 border-green-200';


  // Watch form values for calculations
  const checkInTime = watch("check_in_time");
  const checkOutTime = watch("check_out_time");
  const breakStartTime = watch("break_start_time");
  const breakEndTime = watch("break_end_time");

  // Fetch hr_employees filtered by company
  const { data: employees } = useQuery({
    queryKey: ['mod_rh_funcionarios', companyScope.data.companyId],
    queryFn: async () => {
      if (!companyScope.data.companyId) return [];
      
      // ✅ CORRIGIDO: mod_rh_funcionarios usa hub_company_id
      const { data, error } = await supabase
        .from(TABLES.RH_EMPLOYEES)
        .select('*')
        .eq('hub_company_id', companyScope.data.companyId)
        .order('name');

      if (error) throw error;

      const userIds = [...new Set((data || []).map(employee => employee.user_id).filter(Boolean))];
      if (userIds.length === 0) return data || [];

      const { data: profiles, error: profilesError } = await supabase
        .from('vw_core_profiles')
        .select('user_id, status, is_active, role')
        .in('user_id', userIds);

      if (profilesError) throw profilesError;

      return (data || []).map(employee => {
        const profile = profiles?.find(p => p.user_id === employee.user_id);
        return {
          ...employee,
          profile_status: profile?.status || null,
          profile_is_active: profile?.is_active ?? null,
          profile_role: profile?.role || null,
        };
      });
    },
    enabled: !!companyScope.data.companyId
  });

  // Realtime subscription for mod_rh_funcionarios
  useEffect(() => {
    if (!companyScope.data.companyId) return;

    const channel = supabase
      .channel('mod_rh_funcionarios-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.RH_EMPLOYEES,
          filter: `hub_company_id=eq.${companyScope.data.companyId}`
        },
        (payload) => {
          console.log('📡 Realtime mod_rh_funcionarios:', payload);
          queryClient.invalidateQueries({ queryKey: ['mod_rh_funcionarios', companyScope.data.companyId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyScope.data.companyId, queryClient]);

  // Archive/Unarchive employee mutation
  const archiveEmployeeMutation = useMutation({
    mutationFn: async ({ employeeId, isArchived }: { employeeId: string; isArchived: boolean }) => {
      const { error } = await supabase
        .from(TABLES.RH_EMPLOYEES)
        .update({ is_archived: isArchived })
        .eq('id', employeeId);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.isArchived ? "Funcionário arquivado" : "Funcionário desarquivado",
        description: "A operação foi realizada com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['mod_rh_funcionarios', companyScope.data.companyId] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao arquivar funcionário",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Delete employee mutation
  const deleteEmployeeMutation = useMutation({
    mutationFn: async (employeeId: string) => {
      // First check if employee has a user_id (system access)
      const { data: employee } = await supabase
        .from(TABLES.RH_EMPLOYEES)
        .select('user_id')
        .eq('id', employeeId)
        .single();

      // If has user_id, delete via edge function to clean up auth user
      if (employee?.user_id) {
        const { data, error } = await supabase.functions.invoke('user-management', {
          body: {
            action: 'delete_user',
            userId: employee.user_id
          }
        });
        
        if (error) throw error;
        if (!data?.success) throw new Error('Falha ao excluir usuário do sistema');
      }

      // Delete from mod_rh_funcionarios (will cascade if user was deleted)
      const { error: deleteError } = await supabase
        .from(TABLES.RH_EMPLOYEES)
        .delete()
        .eq('id', employeeId);
      
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      toast({
        title: "Funcionário excluído",
        description: "O funcionário foi removido do sistema.",
      });
      queryClient.invalidateQueries({ queryKey: ['mod_rh_funcionarios', companyScope.data.companyId] });
      setViewMode('list');
      setSelectedEmployee(null);
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir funcionário",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleArchiveEmployee = (employeeId: string, isArchived: boolean) => {
    archiveEmployeeMutation.mutate({ employeeId, isArchived });
  };

  const handleDeleteEmployee = (employeeId: string) => {
    if (window.confirm('Tem certeza que deseja excluir este funcionário? Esta ação não pode ser desfeita.')) {
      deleteEmployeeMutation.mutate(employeeId);
    }
  };

  const accessMutation = useMutation({
    mutationFn: async ({ userId, action }: { userId: string; action: 'approve_user' | 'reject_user' }) => {
      const { data, error } = await supabase.functions.invoke('user-management', {
        body: {
          action,
          userId,
          profileData: action === 'reject_user'
            ? { rejection_reason: 'Acesso bloqueado localmente pelo RH/Admin' }
            : undefined,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Falha ao atualizar acesso');
      return data;
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.action === 'approve_user' ? 'Acesso liberado' : 'Acesso bloqueado',
        description: 'A alteração foi aplicada localmente no sistema.',
      });
      queryClient.invalidateQueries({ queryKey: ['mod_rh_funcionarios', companyScope.data.companyId] });
    },
    onError: (error) => {
      toast({
        title: 'Erro ao atualizar acesso',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const resendCredentialsMutation = useMutation({
    mutationFn: async ({ employeeId, userId, email }: { employeeId: string; userId?: string | null; email?: string | null }) => {
      const { data, error } = await supabase.functions.invoke('resend-employee-credentials', {
        body: {
          employeeId,
          userId: userId ?? undefined,
          email: email ?? undefined,
          companyId: companyScope.data.companyId ?? undefined,
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Falha ao reenviar credenciais');
      return data;
    },
    onSuccess: () => {
      toast({
        title: 'Credenciais reenviadas',
        description: 'Um e-mail com o link para definir a senha foi enviado ao funcionário.',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao reenviar credenciais',
        description: error?.message ?? 'Falha desconhecida',
        variant: 'destructive',
      });
    },
  });



  // Fetch time tracking records  
  const { data: timeRecords, isLoading } = useQuery<TimeRecordWithProfile[]>({
    queryKey: ['time-tracking', selectedDate, companyScope.data.companyId],
    queryFn: async () => {
      if (!companyScope.data.companyId) return [];
      
      console.log('[RH] 🔍 Buscando registros de ponto para company:', companyScope.data.companyId, 'data:', selectedDate);
      
      // As views modulares de RH usam hub_company_id como chave de tenant.
      const { data, error } = await supabase
        .from(TABLES.RH_TIME_TRACKING)
        .select('*')
        .eq('hub_company_id', companyScope.data.companyId)
        .eq('date', selectedDate)
        .order('check_in_time');

      if (error) {
        console.error('[RH] ❌ Erro ao buscar registros:', error);
        throw error;
      }
      
      console.log('[RH] ✅ Registros encontrados:', data?.length || 0);

      // Get user profiles for each record
      if (data) {
        const userIds = [...new Set(data.map(record => record.user_id))];
        const { data: profiles } = await supabase
          .from(TABLES.PROFILES)
          .select('user_id, name, email')
          .in('user_id', userIds);

        // Merge profiles with time records
        return data.map(record => ({
          ...record,
          profiles: profiles?.find(p => p.user_id === record.user_id)
        }));
      }
      
      return data;
    },
    enabled: !!companyScope.data.companyId
  });

  // Create time tracking mutation
  const createTimeTrackingMutation = useMutation({
    mutationFn: async (data: TimeTrackingForm) => {
      // Calculate total hours
      let totalHours = 0;
      let overtimeHours = 0;

      if (data.check_in_time && data.check_out_time) {
        const checkIn = new Date(`1970-01-01T${data.check_in_time}`);
        const checkOut = new Date(`1970-01-01T${data.check_out_time}`);
        
        let workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);

        // Subtract break time if provided
        if (data.break_start_time && data.break_end_time) {
          const breakStart = new Date(`1970-01-01T${data.break_start_time}`);
          const breakEnd = new Date(`1970-01-01T${data.break_end_time}`);
          const breakHours = (breakEnd.getTime() - breakStart.getTime()) / (1000 * 60 * 60);
          workHours -= breakHours;
        }

        totalHours = Math.max(0, workHours);
        overtimeHours = Math.max(0, totalHours - 8); // Assuming 8h is standard workday
      }

      if (!companyScope.data.companyId) throw new Error('Company ID não encontrado');

      // ✅ CORRIGIDO: Usar companyId do hook
      const { error } = await supabase
        .from(TABLES.RH_TIME_TRACKING)
        .insert([{
          ...data,
          hub_company_id: companyScope.data.companyId,
          user_id: data.user_id, // Use the selected user_id from form
          total_hours: totalHours,
          overtime_hours: overtimeHours
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Registro de ponto criado",
        description: "O registro foi adicionado com sucesso.",
      });
      reset();
      queryClient.invalidateQueries({ queryKey: ['time-tracking'] });
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar registro",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Update time tracking mutation
  const _updateTimeTrackingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<TimeTrackingForm> }) => {
      const { error } = await supabase
        .from(TABLES.RH_TIME_TRACKING)
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Registro atualizado",
        description: "O registro foi atualizado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['time-tracking'] });
    }
  });

  const onSubmit = (data: TimeTrackingForm) => {
    createTimeTrackingMutation.mutate(data);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      present: { label: "Presente", variant: "default" as const, icon: CheckCircle },
      absent: { label: "Ausente", variant: "destructive" as const, icon: AlertCircle },
      late: { label: "Atrasado", variant: "secondary" as const, icon: Clock },
      vacation: { label: "Férias", variant: "outline" as const, icon: Users },
      sick: { label: "Atestado", variant: "outline" as const, icon: AlertCircle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.present;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {config.label}
      </Badge>
    );
  };

  const calculateHours = () => {
    if (!checkInTime || !checkOutTime) return 0;
    
    const checkIn = new Date(`1970-01-01T${checkInTime}`);
    const checkOut = new Date(`1970-01-01T${checkOutTime}`);
    
    let workHours = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);

    // Subtract break time if provided
    if (breakStartTime && breakEndTime) {
      const breakStart = new Date(`1970-01-01T${breakStartTime}`);
      const breakEnd = new Date(`1970-01-01T${breakEndTime}`);
      const breakHours = (breakEnd.getTime() - breakStart.getTime()) / (1000 * 60 * 60);
      workHours -= breakHours;
    }

    return Math.max(0, workHours);
  };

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
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${accentGradient} flex items-center justify-center`}>
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Recursos Humanos</h1>
            <Badge variant="outline" className={companyBadgeClass}>{companyBadgeLabel}</Badge>
          </div>
          
          {/* Company Selector for Admins */}
          {companyScope.isAdmin && companyScope.companies.length > 0 && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <Select 
                value={companyScope.data.companyId || ""} 
                onValueChange={(value) => companyScope.setCompanyId(value)}
              >
                <SelectTrigger className="w-[280px]">
                  <SelectValue placeholder="Selecione a empresa" />
                </SelectTrigger>
                <SelectContent>
                  {companyScope.companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name} {company.code ? `(${company.code})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <p className="text-muted-foreground">
          Gerencie funcionários, controle de ponto e folha de pagamento
        </p>
      </div>

      <Tabs defaultValue="pipeline" className="space-y-6">
        <TabsList className="grid w-full grid-cols-9">
          <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          <TabsTrigger value="time-tracking">Controle de Ponto</TabsTrigger>
          <TabsTrigger value="new-record">Novo Registro</TabsTrigger>
          <TabsTrigger value="employees">Funcionários</TabsTrigger>
          <TabsTrigger value="talent-pool">Banco de Talentos</TabsTrigger>
          <TabsTrigger value="interviews">Entrevistas</TabsTrigger>
          <TabsTrigger value="selection-process">Processo Seletivo</TabsTrigger>
          <TabsTrigger value="reports">Relatórios</TabsTrigger>
          <TabsTrigger value="credentials">Credenciais</TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline" className="space-y-6">
          <InterviewPipeline />
        </TabsContent>

        <TabsContent value="time-tracking" className="space-y-6">
          {/* Date Filter */}
          <div className="flex items-center space-x-4">
            <Label>Data:</Label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-48"
            />
          </div>

          {/* Time Records */}
          <div className="grid gap-4">
            {isLoading ? (
              <div className="text-center py-8">Carregando registros...</div>
            ) : timeRecords?.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Nenhum registro encontrado para esta data</p>
                </CardContent>
              </Card>
            ) : (
              timeRecords?.map((record) => (
                <Card key={record.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {record.profiles?.name}
                          {getStatusBadge(record.status)}
                        </CardTitle>
                        <CardDescription>
                          {record.profiles?.email}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total de Horas</p>
                        <p className="text-lg font-semibold">
                          {record.total_hours?.toFixed(1)}h
                          {record.overtime_hours > 0 && (
                            <span className="text-orange-500 text-sm ml-2">
                              (+{record.overtime_hours.toFixed(1)}h extra)
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <Label className="text-muted-foreground">Entrada</Label>
                        <p>{record.check_in_time || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Saída</Label>
                        <p>{record.check_out_time || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Início Pausa</Label>
                        <p>{record.break_start_time || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Fim Pausa</Label>
                        <p>{record.break_end_time || '-'}</p>
                      </div>
                    </div>
                    {record.notes && (
                      <>
                        <Separator className="my-4" />
                        <div>
                          <Label className="text-muted-foreground">Observações</Label>
                          <p className="mt-1">{record.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="new-record">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Novo Registro de Ponto
              </CardTitle>
              <CardDescription>
                Registre ou corrija o ponto de um funcionário
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="user_id">Funcionário *</Label>
                    <Select {...register("user_id", { required: true })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um funcionário" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees?.map((employee) => (
                          <SelectItem key={employee.user_id} value={employee.user_id}>
                            {employee.name} - {employee.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="date">Data *</Label>
                    <Input
                      id="date"
                      type="date"
                      {...register("date", { required: true })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status *</Label>
                    <Select {...register("status", { required: true })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="present">Presente</SelectItem>
                        <SelectItem value="absent">Ausente</SelectItem>
                        <SelectItem value="late">Atrasado</SelectItem>
                        <SelectItem value="vacation">Férias</SelectItem>
                        <SelectItem value="sick">Atestado Médico</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="check_in_time">Horário de Entrada</Label>
                    <Input
                      id="check_in_time"
                      type="time"
                      {...register("check_in_time")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="check_out_time">Horário de Saída</Label>
                    <Input
                      id="check_out_time"
                      type="time"
                      {...register("check_out_time")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="break_start_time">Início da Pausa</Label>
                    <Input
                      id="break_start_time"
                      type="time"
                      {...register("break_start_time")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="break_end_time">Fim da Pausa</Label>
                    <Input
                      id="break_end_time"
                      type="time"
                      {...register("break_end_time")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Horas Calculadas</Label>
                    <div className="p-2 bg-muted rounded text-sm">
                      {calculateHours().toFixed(1)} horas
                      {calculateHours() > 8 && (
                        <span className="text-orange-500 ml-2">
                          (+{(calculateHours() - 8).toFixed(1)}h extra)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea
                    id="notes"
                    {...register("notes")}
                    placeholder="Observações sobre o registro (atraso, saída antecipada, etc.)"
                    rows={3}
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createTimeTrackingMutation.isPending}
                >
                  {createTimeTrackingMutation.isPending ? "Salvando..." : "Salvar Registro"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="employees">
          {viewMode === 'list' && !selectedEmployee && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Funcionários</h2>
                <Button onClick={() => setViewMode('form')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Funcionário
                </Button>
              </div>

              <div className="grid gap-4">
                {employees?.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">Nenhum funcionário encontrado</p>
                    </CardContent>
                  </Card>
                ) : (
                  employees?.map((employee) => (
                    <Card key={employee.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              {employee.name}
                              {employee.user_id && (
                                <Badge
                                  variant={employee.profile_status === 'approved' ? 'outline' : 'secondary'}
                                  className="text-xs"
                                >
                                  {employee.profile_status === 'approved' ? 'Acesso ao Sistema' : 'Acesso Bloqueado'}
                                </Badge>
                              )}
                            </CardTitle>
                            <CardDescription>
                              {employee.email || 'Sem e-mail'} • {employee.role}
                            </CardDescription>
                            {employee.position && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {employee.position} • {employee.department || 'Sem departamento'}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={employee.is_archived ? "secondary" : "default"}>
                              {employee.is_archived ? 'Arquivado' : 'Ativo'}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedEmployee(employee);
                              setViewMode('details');
                            }}
                          >
                            Visualizar Completo
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedEmployee(employee);
                              setViewMode('form');
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleArchiveEmployee(employee.id, !employee.is_archived)}
                          >
                            <Archive className="h-4 w-4 mr-2" />
                            {employee.is_archived ? 'Desarquivar' : 'Arquivar'}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteEmployee(employee.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Excluir
                          </Button>
                          {employee.user_id && (
                            employee.profile_status === 'approved' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={accessMutation.isPending}
                                onClick={() => accessMutation.mutate({ userId: employee.user_id, action: 'reject_user' })}
                              >
                                <Lock className="h-4 w-4 mr-2" />
                                Bloquear Acesso
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={accessMutation.isPending}
                                onClick={() => accessMutation.mutate({ userId: employee.user_id, action: 'approve_user' })}
                              >
                                <UserCheck className="h-4 w-4 mr-2" />
                                Liberar Acesso
                              </Button>
                            )
                          )}
                          {employee.email && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={resendCredentialsMutation.isPending}
                              onClick={() => resendCredentialsMutation.mutate({
                                employeeId: employee.id,
                                userId: employee.user_id,
                                email: employee.email,
                              })}
                              title="Envia e-mail com link para o funcionário definir/redefinir a senha"
                            >
                              <KeyRound className="h-4 w-4 mr-2" />
                              Reenviar credenciais
                            </Button>
                          )}
                        </div>
                        <div className="mt-3 pt-3 border-t text-xs text-muted-foreground">
                          {employee.user_id && employee.email
                            ? 'Acesso local: use Liberar/Bloquear. A senha é definida no cadastro do funcionário.'
                            : 'Sem acesso ao sistema: cadastre um e-mail e senha temporária para liberar login.'}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {viewMode === 'form' && (
            companyScope.isLoading ? (
              <Card>
                <CardContent className="p-8">
                  <div className="flex items-center justify-center gap-3">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="text-muted-foreground">Carregando dados da empresa...</p>
                  </div>
                </CardContent>
              </Card>
            ) : !companyScope.data.companyId ? (
              <Card>
                <CardContent className="p-8">
                  <div className="text-center">
                    <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Empresa não identificada</h3>
                    <p className="text-muted-foreground mb-4">
                      Não foi possível identificar a empresa atual. Por favor, recarregue a página.
                    </p>
                    <Button onClick={() => window.location.reload()}>
                      Recarregar Página
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <EmployeeForm
                employee={selectedEmployee}
                currentCompanyId={companyScope.data.companyId}
                onSuccess={() => {
                  setViewMode('list');
                  setSelectedEmployee(null);
                }}
              onCancel={() => {
                setViewMode('list');
                setSelectedEmployee(null);
              }}
            />
            )
          )}

          {viewMode === 'details' && selectedEmployee && (
            <EmployeeDetails
              employee={selectedEmployee}
              onEdit={() => setViewMode('form')}
              onDelete={() => {
                handleDeleteEmployee(selectedEmployee.id);
                setViewMode('list');
                setSelectedEmployee(null);
              }}
              onArchive={() => {
                handleArchiveEmployee(selectedEmployee.id, !selectedEmployee.is_archived);
                setSelectedEmployee(null);
                setViewMode('list');
              }}
              onBack={() => {
                setSelectedEmployee(null);
                setViewMode('list');
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="talent-pool">
          <TalentPool />
        </TabsContent>

        <TabsContent value="interviews">
          <InterviewManager />
        </TabsContent>

        <TabsContent value="selection-process">
          <SelectionProcess />
        </TabsContent>

        <TabsContent value="reports">
          <HRReports />
        </TabsContent>

        <TabsContent value="credentials">
          {companyScope.data.companyId ? (
            <CredentialsMonitorPanel companyId={companyScope.data.companyId} />
          ) : (
            <Card>
              <CardContent className="text-center py-8 text-muted-foreground">
                Selecione uma empresa para visualizar as credenciais.
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default RH;
