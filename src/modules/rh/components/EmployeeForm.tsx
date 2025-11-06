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
          // First, check if a user profile with this email already exists
          const { data: existingProfile } = await supabase
            .from('core_profiles')
            .select('user_id, company_id, name')
            .eq('email', data.email)
            .maybeSingle();

          if (existingProfile) {
            // User already exists in the system
            // Check if they're from the same company
            if (existingProfile.company_id === currentCompanyId) {
              // Same company - just link the employee to existing user
              employeeData.user_id = existingProfile.user_id;
              
              console.log('✅ Vinculando funcionário ao usuário existente:', {
                email: data.email,
                user_id: existingProfile.user_id,
                name: existingProfile.name
              });
            } else {
              // Different company - don't allow linking
              throw new Error(`Este e-mail já está cadastrado em outra empresa (${existingProfile.company_id}). Use outro e-mail ou cadastre sem e-mail.`);
            }
          } else {
            // User doesn't exist - create new auth user + profile
            // Sanitize data: convert empty strings to null/undefined, ensure proper types
            const sanitizedUserData: any = {
              email: data.email,
              name: data.name,
              company_id: currentCompanyId,
              role: data.role,
              status: 'approved',
            };

            // Only add optional fields if they have non-empty values
            if (data.cpf?.trim()) sanitizedUserData.cpf = data.cpf.trim();
            if (data.phone?.trim()) sanitizedUserData.phone = data.phone.trim();
            if (data.birth_date?.trim()) sanitizedUserData.birth_date = data.birth_date.trim();
            if (data.address?.trim()) sanitizedUserData.address = data.address.trim();
            if (data.position?.trim()) sanitizedUserData.position = data.position.trim();
            if (data.department?.trim()) sanitizedUserData.department = data.department.trim();
            if (data.hire_date?.trim()) sanitizedUserData.hire_date = data.hire_date.trim();
            
            // Convert salary to number if present and valid
            if (data.salary != null && String(data.salary).trim() !== '') {
              const salaryNum = Number(data.salary);
              if (!isNaN(salaryNum)) {
                sanitizedUserData.salary = salaryNum;
              }
            }

            const { data: edgeData, error: edgeError } = await supabase.functions.invoke('user-management', {
              body: {
                action: 'create',
                userData: sanitizedUserData
              }
            });

            if (edgeError) {
              console.error('Edge function error:', edgeError);
              
              // Try to parse error message from response body
              let errorMessage = edgeError.message;
              if (edgeError.context?.body) {
                try {
                  const errorBody = typeof edgeError.context.body === 'string' 
                    ? JSON.parse(edgeError.context.body)
                    : edgeError.context.body;
                  
                  if (errorBody.error) {
                    errorMessage = errorBody.error;
                  }
                } catch (parseErr) {
                  console.warn('Não foi possível parsear erro:', parseErr);
                }
              }
              
              throw new Error(errorMessage);
            }
            
            if (!edgeData?.success) {
              const errorMsg = edgeData?.error || 'Erro desconhecido ao criar usuário';
              console.error('Edge function returned error:', errorMsg);
              throw new Error(errorMsg);
            }

            // Get the created user_id to link with hr_employee
            if (edgeData?.userId) {
              employeeData.user_id = edgeData.userId;
              console.log('✅ Novo usuário criado e vinculado:', {
                email: data.email,
                user_id: edgeData.userId,
                name: data.name
              });
            }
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
