import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { UserCheck, Plus, Clock, Users, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";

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
  company_id: string;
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

  // Watch form values for calculations
  const checkInTime = watch("check_in_time");
  const checkOutTime = watch("check_out_time");
  const breakStartTime = watch("break_start_time");
  const breakEndTime = watch("break_end_time");

  // Fetch profiles (employees)
  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, name, email, role')
        .neq('role', 'admin_grupo');

      if (error) throw error;
      return data;
    }
  });

  // Fetch time tracking records  
  const { data: timeRecords, isLoading } = useQuery<TimeRecordWithProfile[]>({
    queryKey: ['time-tracking', selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employee_time_tracking')
        .select('*')
        .eq('date', selectedDate)
        .order('check_in_time');

      if (error) throw error;

      // Get user profiles for each record
      if (data) {
        const userIds = [...new Set(data.map(record => record.user_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, name, email')
          .in('user_id', userIds);

        // Merge profiles with time records
        return data.map(record => ({
          ...record,
          profiles: profiles?.find(p => p.user_id === record.user_id)
        }));
      }
      
      return data;
    }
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

      const { data: user } = await supabase.auth.getUser();
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('user_id', user.user?.id)
        .single();

      const { error } = await supabase
        .from('employee_time_tracking')
        .insert([{
          ...data,
          company_id: profile?.company_id,
          user_id: user.user?.id,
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
  const updateTimeTrackingMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<TimeTrackingForm> }) => {
      const { error } = await supabase
        .from('employee_time_tracking')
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
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-indigo-500 to-blue-500 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Recursos Humanos</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Gerencie funcionários, controle de ponto e folha de pagamento
        </p>
      </div>

      <Tabs defaultValue="time-tracking" className="space-y-6">
        <TabsList>
          <TabsTrigger value="time-tracking">Controle de Ponto</TabsTrigger>
          <TabsTrigger value="new-record">Novo Registro</TabsTrigger>
          <TabsTrigger value="employees">Funcionários</TabsTrigger>
          <TabsTrigger value="reports">Relatórios</TabsTrigger>
        </TabsList>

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
                    <Select onValueChange={(value) => register("user_id").onChange({ target: { value } })}>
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
                    <Select onValueChange={(value) => register("status").onChange({ target: { value } })}>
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
                <Card key={employee.user_id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>{employee.name}</CardTitle>
                        <CardDescription>
                          {employee.email} • {employee.role}
                        </CardDescription>
                      </div>
                      <Badge variant="outline">Ativo</Badge>
                    </div>
                  </CardHeader>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>Relatórios de RH</CardTitle>
              <CardDescription>
                Análises e relatórios sobre funcionários e ponto
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-center">
                      <Users className="w-8 h-8 mx-auto text-blue-500 mb-2" />
                      <p className="text-2xl font-bold">{employees?.length || 0}</p>
                      <p className="text-sm text-muted-foreground">Funcionários Ativos</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="text-center">
                      <Clock className="w-8 h-8 mx-auto text-green-500 mb-2" />
                      <p className="text-2xl font-bold">
                        {timeRecords?.filter(r => r.status === 'present').length || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Presentes Hoje</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="text-center">
                      <AlertCircle className="w-8 h-8 mx-auto text-orange-500 mb-2" />
                      <p className="text-2xl font-bold">
                        {timeRecords?.reduce((acc, r) => acc + (r.overtime_hours || 0), 0).toFixed(1)}h
                      </p>
                      <p className="text-sm text-muted-foreground">Horas Extras Hoje</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default RH;