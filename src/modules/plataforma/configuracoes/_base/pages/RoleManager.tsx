import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Switch } from '@/core/ui/library/switch';
import { Label } from '@/core/ui/library/label';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Lock, RotateCcw, Save, Shield } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';

// Define known capabilities for the system
const CAPABILITIES = {
  theme: [
    { id: 'can_manage_theme', label: 'Gerenciar Temas', description: 'Criar e editar temas globais' },
    { id: 'can_edit_colors', label: 'Editar Cores', description: 'Alterar paleta de cores do sistema' },
    { id: 'can_edit_fonts', label: 'Editar Tipografia', description: 'Alterar fontes globais' },
  ],
  builder: [
    { id: 'can_access_builder', label: 'Acessar Visual Builder', description: 'Usar o construtor visual' },
    { id: 'can_save_layouts', label: 'Salvar Layouts', description: 'Salvar alterações em páginas' },
    { id: 'can_edit_global_modules', label: 'Editar Módulos Globais', description: 'Alterar módulos que afetam todo o site' },
  ],
  system: [
    { id: 'can_manage_menus', label: 'Gerenciar Menus', description: 'Criar e editar menus de navegação' },
    { id: 'can_manage_users', label: 'Gerenciar Usuários', description: 'Criar e editar contas de usuários' },
    { id: 'can_access_network_admin', label: 'Acesso Rede (Multitenant)', description: 'Ver dados de outras empresas (SuperAdmin)' },
  ]
};

export default function RoleManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: permissions } = useUserPermissions();
  const isAdmin = permissions?.isAdmin === true;
  const canEditRoles = permissions?.isSuperAdmin === true || permissions?.role === 'admin_grupo';
  const [activeTab, setActiveTab] = useState<string>('all');

  // Fetch Roles
  const { data: roles, isLoading } = useQuery({
    queryKey: ['core_user_roles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vw_core_user_roles')
        .select('*')
        .order('access_level', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: isAdmin
  });

  // Update Role Mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, permissions }: { id: string, permissions: unknown }) => {
      const { error } = await supabase
        .from('vw_core_user_roles')
        .update({ permissions })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['core_user_roles'] });
      toast({ title: 'Permissões atualizadas', description: 'As alterações foram salvas com sucesso.' });
    },
    onError: (err) => {
      toast({ title: 'Erro', description: 'Falha ao salvar permissões.', variant: 'destructive' });
    }
  });

  const handleToggle = (role: unknown, capabilityId: string, value: boolean) => {
    const currentPermissions = role.permissions || {};
    const newPermissions = { ...currentPermissions, [capabilityId]: value };
    updateRoleMutation.mutate({ id: role.id, permissions: newPermissions });
  };

  if (!isAdmin) {
    return (
      <div className="p-8 text-center">
        <Shield className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold">Acesso Negado</h2>
        <p className="text-muted-foreground">Apenas administradores podem consultar esta área.</p>
      </div>
    );
  }

  if (isLoading) return <div className="p-8 text-center">Carregando Papéis...</div>;

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Lock className="w-8 h-8" />
          Editor de Papéis e Permissões
        </h1>
        <p className="text-muted-foreground mt-2">
          Gerencie o que cada nível de acesso pode fazer no sistema (Modelo Divi).
        </p>
        {!canEditRoles && (
          <p className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Este administrador pode consultar os módulos, mas somente o Admin do Grupo pode alterar a matriz global.
          </p>
        )}
      </div>

      <Tabs defaultValue={roles?.[0]?.id} orientation="vertical" className="flex gap-6">
        <div className="w-64 flex-shrink-0">
            <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Papéis Disponíveis</h3>
            <TabsList className="flex flex-col h-auto bg-transparent border space-y-1 p-2 rounded-lg">
            {roles?.map(role => (
                <TabsTrigger 
                    key={role.id} 
                    value={role.id}
                    className="w-full justify-start px-3 py-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                >
                    <div className="flex flex-col items-start">
                        <span className="font-semibold">{role.name}</span>
                        <span className="text-xs opacity-70">Nível {role.access_level}</span>
                    </div>
                </TabsTrigger>
            ))}
            </TabsList>
        </div>

        <div className="flex-1">
            {roles?.map(role => (
                <TabsContent key={role.id} value={role.id} className="mt-0 space-y-6">
                    <Card>
                        <CardHeader className="border-b bg-muted/30">
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle>Permissões de {role.name}</CardTitle>
                                    <CardDescription>{role.description || 'Sem descrição definida.'}</CardDescription>
                                </div>
                                {role.is_system && <Badge variant="secondary">Sistema (Protegido)</Badge>}
                            </div>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="space-y-8">
                                {/* Theme Capabilities */}
                                <div>
                                    <h4 className="text-sm font-bold uppercase text-muted-foreground mb-4 flex items-center gap-2">
                                        <span className="w-1 h-4 bg-purple-500 rounded-full"/> Design & Tema
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {CAPABILITIES.theme.map(cap => (
                                            <div key={cap.id} className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/50 transition-colors">
                                                <div className="space-y-0.5">
                                                    <Label className="text-base">{cap.label}</Label>
                                                    <p className="text-xs text-muted-foreground">{cap.description}</p>
                                                </div>
                                                <Switch 
                                                    checked={role.permissions?.[cap.id] === true || (role.access_level === 0)} 
                                                    disabled={!canEditRoles || role.access_level === 0} // Global matrix is restricted to group admin
                                                    onCheckedChange={(val) => handleToggle(role, cap.id, val)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Builder Capabilities */}
                                <div>
                                    <h4 className="text-sm font-bold uppercase text-muted-foreground mb-4 flex items-center gap-2">
                                        <span className="w-1 h-4 bg-blue-500 rounded-full"/> Visual Builder
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {CAPABILITIES.builder.map(cap => (
                                            <div key={cap.id} className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/50 transition-colors">
                                                <div className="space-y-0.5">
                                                    <Label className="text-base">{cap.label}</Label>
                                                    <p className="text-xs text-muted-foreground">{cap.description}</p>
                                                </div>
                                                <Switch 
                                                    checked={role.permissions?.[cap.id] === true || (role.access_level === 0)}
                                                    disabled={!canEditRoles || role.access_level === 0}
                                                    onCheckedChange={(val) => handleToggle(role, cap.id, val)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            ))}
        </div>
      </Tabs>
    </div>
  );
}
