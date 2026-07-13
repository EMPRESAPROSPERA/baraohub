import { useEffect } from "react";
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
import { TABLES } from "@/core/utils/supabase-tables";
interface EmployeeFormData {
  name: string;
  email?: string;
  access_password?: string;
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

const defaultEmployeeFormValues: EmployeeFormData = {
  name: "",
  email: "",
  access_password: "",
  cpf: "",
  phone: "",
  birth_date: "",
  address: "",
  position: "",
  department: "",
  salary: undefined,
  hire_date: "",
  role: "colaborador",
};

const toDateInputValue = (value?: string | null) => {
  if (!value) return "";
  return String(value).slice(0, 10);
};

const toEmployeeFormValues = (employee?: unknown): EmployeeFormData => {
  if (!employee) return defaultEmployeeFormValues;

  const record = employee as Partial<EmployeeFormData>;

  return {
    ...defaultEmployeeFormValues,
    name: record.name || "",
    email: record.email || "",
    access_password: "",
    cpf: record.cpf || "",
    phone: record.phone || "",
    birth_date: toDateInputValue(record.birth_date),
    address: record.address || "",
    position: record.position || "",
    department: record.department || "",
    salary: record.salary,
    hire_date: toDateInputValue(record.hire_date),
    role: record.role || "colaborador",
  };
};

interface EmployeeFormProps {
  employee?: unknown;
  currentCompanyId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const EmployeeForm = ({ employee, currentCompanyId, onSuccess, onCancel }: EmployeeFormProps) => {
  const { register, handleSubmit, setValue, reset, watch } = useForm<EmployeeFormData>({
    defaultValues: toEmployeeFormValues(employee)
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const selectedRole = watch("role");

  useEffect(() => {
    reset(toEmployeeFormValues(employee));
  }, [employee, reset]);

  const saveEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      // Validar empresa antes de qualquer operação
      if (!currentCompanyId || currentCompanyId.trim() === '') {
        throw new Error('Empresa não identificada. Por favor, recarregue a página e tente novamente.');
      }

      console.log('🏢 Iniciando cadastro/atualização de funcionário para empresa:', currentCompanyId);

      if (employee) {
        const employeeId = (employee as { id?: string }).id;
        if (!employeeId) {
          throw new Error('Funcionário inválido para atualização.');
        }

        // Update existing employee in mod_rh_funcionarios
        const updateData: Record<string, unknown> = {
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

        // Use the public view which supports UPDATE via PostgreSQL auto-routing
        const { error } = await supabase
          .from(TABLES.RH_EMPLOYEES)
          .update(updateData)
          .eq('id', employeeId);

        if (error) throw error;
      } else {
        // Create new employee
        // ⚠️ vw_mod_rh_funcionarios / mod_rh.employees NÃO possui company_id, apenas hub_company_id
        const employeeData: Record<string, unknown> = {
          name: data.name,
          hub_company_id: currentCompanyId,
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

        // If email provided, create/link auth user locally with admin-defined password.
        if (data.email) {
          if (!data.access_password || data.access_password.length < 8) {
            throw new Error('Informe uma senha temporária com pelo menos 8 caracteres para liberar acesso ao sistema.');
          }

          console.log('🔐 Criando/vinculando usuário local:', { email: data.email, name: data.name });

          const { data: createUserResponse, error: createUserError } = await supabase.functions.invoke('user-management', {
            body: {
              action: 'create_user',
              userData: {
                email: data.email,
                password: data.access_password,
                name: data.name,
                company_id: currentCompanyId,
                role: data.role,
                status: 'approved',
              },
            }
          });

          if (createUserError) {
            console.error('❌ Erro ao criar usuário:', createUserError);
            throw new Error(`Erro ao criar usuário: ${createUserError.message}`);
          }

          const createdUserId = createUserResponse?.user_id || createUserResponse?.userId;
          if (!createUserResponse?.success || !createdUserId) {
            throw new Error(createUserResponse?.error || 'Falha ao criar usuário');
          }

          employeeData.user_id = createdUserId;

          console.log('✅ Usuário local liberado:', {
            email: data.email,
            user_id: createdUserId,
            name: data.name
          });
        } else {
          // No email provided - employee without system access
          console.log('ℹ️ Cadastrando funcionário SEM acesso ao sistema (sem e-mail)');
        }

        // Insert into public view which routes to mod_rh.employees automatically
        const { error: upsertError } = await supabase
          .from(TABLES.RH_EMPLOYEES)
          .insert({
            ...employeeData,
            is_archived: false,
          });

        if (upsertError) throw upsertError;
      }
    },
    onSuccess: () => {
      toast({
        title: employee ? "Funcionário atualizado" : "Funcionário cadastrado",
        description: "As informações foram salvas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['mod_rh_funcionarios', currentCompanyId] });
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

            {!employee && (
              <div className="space-y-2">
                <Label htmlFor="access_password">Senha temporária de acesso</Label>
                <Input
                  id="access_password"
                  type="password"
                  autoComplete="new-password"
                  {...register("access_password")}
                  placeholder="Mínimo 8 caracteres"
                />
                <p className="text-xs text-muted-foreground">
                  Obrigatória somente quando houver e-mail e acesso ao sistema.
                </p>
              </div>
            )}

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
              <input type="hidden" {...register("role", { required: true })} />
              <Select
                value={selectedRole || "colaborador"}
                onValueChange={(value) => setValue("role", value, { shouldDirty: true, shouldValidate: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a função" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="colaborador">Colaborador</SelectItem>
                  <SelectItem value="vendedor">Vendedor</SelectItem>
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
