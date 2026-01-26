import { useState } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { Separator } from "@/core/ui/library/separator";

interface UserSettings {
  name: string;
  email: string;
  role: string;
}

export const UserSettingsTab = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { register: registerUser, handleSubmit: handleSubmitUser, setValue: setUserValue } = useForm<UserSettings>();
  
  const { data: profile } = useQuery({
    queryKey: ['current-profile'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');
      
      const { data, error } = await supabase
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

  const updateUserMutation = useMutation({
    mutationFn: async (data: UserSettings) => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('No user found');

      const updateData: unknown = {
        name: data.name,
        email: data.email,
      };

      const { error } = await supabase
        .from('vw_core_profiles')
        .update(updateData)
        .eq('user_id', user.user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-profile'] });
      toast({
        title: "Configurações atualizadas",
        description: "Suas configurações foram salvas com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    }
  });

  const onSubmitUser = (data: UserSettings) => {
    updateUserMutation.mutate(data);
  };

  // Preencher dados do usuário atual
  if (profile) {
    setUserValue('name', profile.name);
    setUserValue('email', profile.email);
    setUserValue('role', profile.role);
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Meu Perfil</h3>
        <p className="text-sm text-muted-foreground">
          Gerencie suas informações pessoais e de acesso.
        </p>
      </div>
      <Separator />
      <Card>
        <CardContent className="p-6">
          <form onSubmit={handleSubmitUser(onSubmitUser)} className="space-y-8">
            
            {/* Avatar Section (Placeholder) */}
            <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold border-2 border-primary/20">
                {profile?.name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="space-y-1">
                <h4 className="font-medium">{profile?.name || "Usuário"}</h4>
                <p className="text-xs text-muted-foreground">{profile?.email}</p>
                <Button variant="outline" size="sm" type="button" className="h-7 text-xs" disabled>
                  Alterar Foto
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="user_name">Nome Completo</Label>
                <Input
                  id="user_name"
                  {...registerUser("name")}
                  placeholder="Seu nome completo"
                  className="bg-muted/30"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user_email">Email</Label>
                <Input
                  id="user_email"
                  type="email"
                  {...registerUser("email")}
                  placeholder="seu@email.com"
                  className="bg-muted/30"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="user_role">Perfil de Acesso</Label>
              <div className="flex items-center gap-2">
                <Select value={profile?.role} disabled>
                  <SelectTrigger id="user_role" className="bg-muted/50 w-full md:w-[300px]">
                    <SelectValue placeholder="Selecione um perfil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="colaborador">Colaborador</SelectItem>
                    <SelectItem value="gerente_comercial">Gerente Comercial</SelectItem>
                    <SelectItem value="gerente_financeiro">Gerente Financeiro</SelectItem>
                    <SelectItem value="gerente_rh">Gerente de RH</SelectItem>
                    <SelectItem value="gerente_marketing">Gerente de Marketing</SelectItem>
                    <SelectItem value="gerente_producao">Gerente de Produção</SelectItem>
                    <SelectItem value="gerente_logistica">Gerente de Logística</SelectItem>
                    <SelectItem value="gerente_geral">Gerente Geral</SelectItem>
                    <SelectItem value="admin_grupo">Admin do Grupo</SelectItem>
                    <SelectItem value="superadmin">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground italic">
                  (O perfil é gerenciado pelo administrador)
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t">
              <Button 
                type="submit" 
                className="w-full md:w-auto min-w-[150px]"
                disabled={updateUserMutation.isPending}
              >
                {updateUserMutation.isPending ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};