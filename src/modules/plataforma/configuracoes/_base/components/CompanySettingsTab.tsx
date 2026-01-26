import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Settings } from "lucide-react";
import { Separator } from "@/core/ui/library/separator";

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
        .from('vw_core_profiles')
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
      <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground animate-in fade-in zoom-in-95 duration-300">
        <div className="bg-muted/30 p-4 rounded-full mb-4">
          <Settings className="h-8 w-8 opacity-50" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-1">Acesso Restrito</h3>
        <p className="max-w-md text-sm">
          Apenas administradores podem gerenciar as configurações da empresa.
          Entre em contato com o responsável se precisar alterar estes dados.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Dados da Empresa</h3>
        <p className="text-sm text-muted-foreground">
          Gerencie as informações principais da sua organização.
        </p>
      </div>
      <Separator />
      
      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmitCompany(onSubmitCompany)} className="space-y-8">
            
            {/* Company Identity Header */}
            <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-lg bg-primary/5 flex items-center justify-center text-primary text-3xl font-bold border-2 border-primary/10 shadow-sm">
                {profile?.companies?.name?.charAt(0).toUpperCase() || "E"}
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-semibold tracking-tight">{profile?.companies?.name || "Minha Empresa"}</h4>
                <div className="flex items-center gap-2">
                   <div className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded font-mono font-medium">
                      {profile?.companies?.code || "SEM CODIGO"}
                   </div>
                   <span className="text-xs text-muted-foreground">Código da Filial</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="company_name">Razão Social / Nome</Label>
                <Input
                  id="company_name"
                  {...registerCompany("name")}
                  placeholder="Nome da empresa"
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company_code">Código Identificador</Label>
                <Input
                  id="company_code"
                  {...registerCompany("code")}
                  placeholder="CODIGO"
                  className="bg-muted/30 font-mono"
                />
                <p className="text-[10px] text-muted-foreground">
                   * Código único usado para integrações e identificação no sistema.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button 
                type="submit" 
                className="w-full md:w-auto min-w-[150px]"
                disabled={updateCompanyMutation.isPending}
              >
                {updateCompanyMutation.isPending ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};