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
        .from('core_profiles')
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
        .from('core_profiles')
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Save className="h-5 w-5" />
          Configurações do Usuário
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmitUser(onSubmitUser)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="user_name">Nome Completo</Label>
              <Input
                id="user_name"
                {...registerUser("name")}
                placeholder="Seu nome completo"
              />
            </div>
            <div>
              <Label htmlFor="user_email">Email</Label>
              <Input
                id="user_email"
                type="email"
                {...registerUser("email")}
                placeholder="seu@email.com"
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="user_role">Perfil de Acesso</Label>
            <Select value={profile?.role} disabled>
              <SelectTrigger id="user_role">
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
          </div>

          <Button 
            type="submit" 
            className="w-full"
            disabled={updateUserMutation.isPending}
          >
            {updateUserMutation.isPending ? "Salvando..." : "Salvar Configurações"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};