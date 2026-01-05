import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings } from "lucide-react";

interface CompanySettings {
  name: string;
  code: string;
}

export const CompanySettingsTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register: registerCompany, handleSubmit: handleSubmitCompany, setValue: setCompanyValue } = useForm<CompanySettings>();
  
  const { data: profile } = useQuery({
    queryKey: ['current-profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');
      
      const { data, error } = await supabase
        .schema('core')
        .from('profiles')
        .select(`
          *,
          companies:company_id (name, code)
        `)
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  const updateCompanyMutation = useMutation({
    mutationFn: async (data: CompanySettings) => {
      if (!profile?.company_id) throw new Error('No company found');

      const updateData: unknown = {
        name: data.name,
        code: data.code,
      };

      const { error } = await supabase
        .schema('core')
        .from('hub_companies')
        .update(updateData)
        .eq('id', profile.company_id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-profile'] });
      toast({
        title: "Empresa atualizada",
        description: "Os dados da empresa foram atualizados com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro ao atualizar empresa",
        description: "Não foi possível atualizar os dados da empresa.",
        variant: "destructive",
      });
    }
  });

  const onSubmitCompany = (data: CompanySettings) => {
    updateCompanyMutation.mutate(data);
  };

  // Preencher dados da empresa atual
  if (profile?.companies) {
    setCompanyValue('name', profile.companies.name);
    setCompanyValue('code', profile.companies.code);
  }

  if (profile?.role !== 'admin_grupo' && profile?.role !== 'superadmin') {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground text-center">
            Você não tem permissão para editar as configurações da empresa.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Configurações da Empresa
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmitCompany(onSubmitCompany)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="company_name">Nome da Empresa</Label>
              <Input
                id="company_name"
                {...registerCompany("name")}
                placeholder="Nome da empresa"
              />
            </div>
            <div>
              <Label htmlFor="company_code">Código da Empresa</Label>
              <Input
                id="company_code"
                {...registerCompany("code")}
                placeholder="CODIGO"
              />
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full"
            disabled={updateCompanyMutation.isPending}
          >
            {updateCompanyMutation.isPending ? "Salvando..." : "Salvar Empresa"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};