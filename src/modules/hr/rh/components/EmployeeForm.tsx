import { useForm } from "react-hook-form";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";

interface EmployeeFormData {
  name: string;
  email?: string;
  cpf?: string;
  phone?: string;
  birth_date?: string;
  address?: string;
  position?: string;
  department?: string;
  salary?: number;
  hire_date?: string;
  role: string;
}

interface EmployeeFormProps {
  employee?: any;
  currentCompanyId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const EmployeeForm = ({ employee, currentCompanyId, onSuccess, onCancel }: EmployeeFormProps) => {
  const { register, handleSubmit, setValue } = useForm<EmployeeFormData>({
    defaultValues: employee || {}
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const saveEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      // Validar empresa antes de qualquer operação
      if (!currentCompanyId || currentCompanyId.trim() === '') {
        throw new Error('Empresa não identificada. Por favor, recarregue a página e tente novamente.');
      }

      console.log('🏢 Iniciando cadastro/atualização de funcionário para empresa:', currentCompanyId);

      if (employee) {
        // Update existing employee in hr_employees
        const updateData: any = {
          name: data.name,
          cpf: data.cpf,
          phone: data.phone,
          birth_date: data.birth_date,
          address: data.address,
          position: data.position,
          department: data.department,
          salary: data.salary,
          hire_date: data.hire_date,
          role: data.role,
        };

        // Only update email if provided
        if (data.email) {
          updateData.email = data.email;
        }

        const { error } = await supabase
          .from('hr_employees')
          .update(updateData)
          .eq('id', employee.id);

        if (error) throw error;
      } else {
        // Create new employee
        const employeeData: any = {
          name: data.name,
          company_id: currentCompanyId,
          hub_company_id: currentCompanyId, // CORREÇÃO: Adicionar hub_company_id para RLS
          role: data.role,
        };

        // Add optional fields if they have values
        if (data.email) employeeData.email = data.email;
        if (data.cpf) employeeData.cpf = data.cpf;
        if (data.phone) employeeData.phone = data.phone;
        if (data.birth_date) employeeData.birth_date = data.birth_date;
        if (data.address) employeeData.address = data.address;
        if (data.position) employeeData.position = data.position;
        if (data.department) employeeData.department = data.department;
        if (data.salary) employeeData.salary = data.salary;
        if (data.hire_date) employeeData.hire_date = data.hire_date;

        // If email provided, check if user already exists or create new one
        if (data.email) {
          // Check both old and new profile tables
          const [profileCheck, coreProfileCheck] = await Promise.all([
            supabase
              .from('profiles')
              .select('user_id, company_id, name')
              .eq('email', data.email)
              .maybeSingle(),
            supabase
              .from('core_profiles')
              .select('user_id')
              .eq('email', data.email)
              .maybeSingle()
          ]);

          const existingProfile = profileCheck.data || coreProfileCheck.data;

          if (existingProfile) {
            // User already exists - just link to hr_employees
            employeeData.user_id = existingProfile.user_id;
            
            console.log('✅ Vinculando funcionário ao usuário existente:', {
              email: data.email,
              user_id: existingProfile.user_id
            });
          } else {
            // Create new user via direct creation (simplified approach)
            const tempPassword = `Temp${Math.random().toString(36).slice(-8)}!`;
            
            console.log('🔐 Criando novo usuário:', { email: data.email, name: data.name });

            const { data: authData, error: authError } = await supabase.auth.admin.createUser({
              email: data.email,
              password: tempPassword,
              email_confirm: true,
              user_metadata: {
                name: data.name
              }
            });

            if (authError) {
              console.error('❌ Erro ao criar usuário:', authError);
              throw new Error(`Erro ao criar usuário: ${authError.message}`);
            }

            if (!authData?.user?.id) {
              throw new Error('Falha ao obter ID do usuário criado');
            }

            employeeData.user_id = authData.user.id;

            // Create profile record
            const { error: profileError } = await supabase
              .from('profiles')
              .insert({
                user_id: authData.user.id,
                email: data.email,
                name: data.name,
                company_id: currentCompanyId,
                role: data.role,
                status: 'approved',
                is_active: true
              });

            if (profileError) {
              console.error('❌ Erro ao criar perfil:', profileError);
              // Don't throw - profile might be created by trigger
              console.warn('⚠️ Continuando sem criar perfil (pode ter sido criado por trigger)');
            }

            // Sync to user_roles
            await supabase
              .from('user_roles')
              .upsert({
                user_id: authData.user.id,
                role: data.role
              }, {
                onConflict: 'user_id,role'
              });

            // Sync to core_user_companies  
            await supabase
              .from('core_user_companies')
              .upsert({
                user_id: authData.user.id,
                company_id: currentCompanyId,
                is_default: true
              }, {
                onConflict: 'user_id,company_id'
              });

            console.log('✅ Novo usuário criado:', {
              email: data.email,
              user_id: authData.user.id,
              name: data.name
            });
          }
        } else {
          // No email provided - employee without system access
          console.log('ℹ️ Cadastrando funcionário SEM acesso ao sistema (sem e-mail)');
        }

        // Upsert into hr_employees to evitar duplicidade quando o trigger também insere
        const { error: upsertError } = await supabase
          .from('hr_employees')
          .upsert([
            {
              ...employeeData,
              is_archived: false,
            }
          ], {
            onConflict: 'company_id,email',
            ignoreDuplicates: false,
          });

        if (upsertError) throw upsertError;
      }
    },
    onSuccess: () => {
      toast({
        title: employee ? "Funcionário atualizado" : "Funcionário cadastrado",
        description: "As informações foram salvas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['hr-employees', currentCompanyId] });
      onSuccess();
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar funcionário",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: EmployeeFormData) => {
    saveEmployeeMutation.mutate(data);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{employee ? 'Editar Funcionário' : 'Cadastrar Novo Funcionário'}</CardTitle>
        <CardDescription>
          {employee ? 'Atualize as informações do funcionário' : 'Preencha os dados do novo funcionário'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome Completo *</Label>
              <Input
                id="name"
                {...register("name", { required: true })}
                placeholder="Nome completo do funcionário"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                {...register("email")}
                placeholder="email@exemplo.com"
                disabled={!!employee}
              />
              <p className="text-xs text-muted-foreground">
                {employee 
                  ? 'E-mail não pode ser alterado' 
                  : 'Opcional. Forneça apenas se o funcionário precisar de acesso ao sistema.'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cpf">CPF</Label>
              <Input
                id="cpf"
                {...register("cpf")}
                placeholder="000.000.000-00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input
                id="phone"
                {...register("phone")}
                placeholder="(00) 00000-0000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="birth_date">Data de Nascimento</Label>
              <Input
                id="birth_date"
                type="date"
                {...register("birth_date")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hire_date">Data de Admissão</Label>
              <Input
                id="hire_date"
                type="date"
                {...register("hire_date")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="position">Cargo</Label>
              <Input
                id="position"
                {...register("position")}
                placeholder="Ex: Analista de Sistemas"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Departamento</Label>
              <Input
                id="department"
                {...register("department")}
                placeholder="Ex: Tecnologia"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="salary">Salário</Label>
              <Input
                id="salary"
                type="number"
                step="0.01"
                {...register("salary")}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Função no Sistema *</Label>
              <Select {...register("role", { required: true })} onValueChange={(value) => setValue("role", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a função" />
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
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Endereço Completo</Label>
            <Textarea
              id="address"
              {...register("address")}
              placeholder="Rua, número, bairro, cidade, estado, CEP"
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              className="flex-1"
              disabled={saveEmployeeMutation.isPending}
            >
              {saveEmployeeMutation.isPending ? "Salvando..." : employee ? "Atualizar" : "Cadastrar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
