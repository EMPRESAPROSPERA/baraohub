import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { AvatarUpload } from './AvatarUpload';
import { useUpdateUserProfile } from '../hooks/useUserProfileManagement';
import { useAllRoles } from '../hooks/useRoleManagement';
import { useUpdateUserPermissions } from '../hooks/useUserPermissions';
import { Briefcase, Clock, Shield, User } from 'lucide-react';
import { LEVEL_DESCRIPTIONS } from '../types/accessLevels';

interface UserEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: unknown;
}

export const UserEditModal: React.FC<UserEditModalProps> = ({
  open,
  onOpenChange,
  user
}) => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    bio: '',
    company: '',
    department: '',
    job_title: '',
  });

  const updateProfile = useUpdateUserProfile();
  const updatePermissions = useUpdateUserPermissions();
  const { data: roles } = useAllRoles();

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
        company: user.company || '',
        department: user.department || '',
        job_title: user.job_title || '',
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await updateProfile.mutateAsync({
      userId: user.id,
      ...formData
    });
    
    onOpenChange(false);
  };

  const handleRoleChange = async (newRole: string) => {
    await updatePermissions.mutateAsync({
      userId: user.id,
      role: newRole
    });
  };

  const handlePermissionToggle = async (permission: string, value: boolean) => {
    await updatePermissions.mutateAsync({
      userId: user.id,
      permission,
      permissionValue: value
    });
  };

  if (!user) return null;

  const userRole = roles?.find(r => r.name === user.role);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Editar Usu�rio
          </DialogTitle>
          <DialogDescription>
            Gerencie informa��es, permiss�es e configura��es do usu�rio
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">Perfil</TabsTrigger>
            <TabsTrigger value="work">Trabalho</TabsTrigger>
            <TabsTrigger value="permissions">Permiss�es</TabsTrigger>
            <TabsTrigger value="activity">Atividade</TabsTrigger>
          </TabsList>

          {/* Tab: Perfil */}
          <TabsContent value="profile" className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-4">
                <AvatarUpload
                  userId={user.id}
                  currentUrl={user.avatar_url}
                  currentName={`${user.first_name?.[0] || user.email?.[0] || 'U'}`}
                  onUploadComplete={(url) => {
                    updateProfile.mutate({
                      userId: user.id,
                      avatar_url: url
                    });
                  }}
                />

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">Primeiro Nome *</Label>
                    <Input
                      id="first_name"
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="last_name">Sobrenome *</Label>
                    <Input
                      id="last_name"
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">Biografia</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    rows={3}
                    placeholder="Conte um pouco sobre voc�..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? 'Salvando...' : 'Salvar Perfil'}
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* Tab: Trabalho */}
          <TabsContent value="work" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="h-5 w-5 text-blue-600" />
                <h3 className="font-medium">Informa��es Profissionais</h3>
              </div>

              <div className="space-y-2">
                <Label htmlFor="company">Empresa</Label>
                <Input
                  id="company"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="Nome da empresa"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="department">Departamento</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder="Ex: Vendas, Marketing"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="job_title">Cargo</Label>
                  <Input
                    id="job_title"
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    placeholder="Ex: Gerente de Vendas"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => {
                    updateProfile.mutate({
                      userId: user.id,
                      company: formData.company,
                      department: formData.department,
                      job_title: formData.job_title,
                    });
                    onOpenChange(false);
                  }}
                  disabled={updateProfile.isPending}
                >
                  {updateProfile.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* Tab: Permiss�es */}
          <TabsContent value="permissions" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="h-5 w-5 text-purple-600" />
                <h3 className="font-medium">Roles e Permiss�es</h3>
              </div>

              {/* Role Selector */}
              <div className="space-y-2">
                <Label>Role / Fun��o</Label>
                <Select
                  value={user.role}
                  onValueChange={handleRoleChange}
                  disabled={updatePermissions.isPending}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles?.map((role) => (
                      <SelectItem key={role.id} value={role.name}>
                        {role.name} (N�vel {role.access_level})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {userRole && (
                  <p className="text-sm text-muted-foreground">
                    {LEVEL_DESCRIPTIONS[userRole.access_level as keyof typeof LEVEL_DESCRIPTIONS]}
                  </p>
                )}
              </div>

              <Separator />

              {/* Permiss�es Individuais */}
              <div>
                <h4 className="text-sm font-medium mb-3">Permiss�es Individuais</h4>
                <p className="text-xs text-muted-foreground mb-4">
                  Override manual das permiss�es padr�o do role
                </p>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'can_access_crm', label: 'Acessar CRM' },
                    { key: 'can_import_leads', label: 'Importar Leads' },
                    { key: 'can_mass_whatsapp', label: 'Disparo WhatsApp' },
                    { key: 'can_mass_email', label: 'Disparo Email' },
                    { key: 'can_see_financial', label: '�rea Financeira' },
                    { key: 'can_see_reports', label: 'Relat�rios' },
                    { key: 'can_see_all_deals', label: 'Ver Todos os Neg�cios' },
                    { key: 'can_create_campaigns', label: 'Criar Campanhas' },
                    { key: 'can_access_proposals', label: 'Acessar Propostas' },
                  ].map((perm) => (
                    <div key={perm.key} className="flex items-center justify-between p-3 rounded-lg border">
                      <span className="text-sm">{perm.label}</span>
                      <Switch
                        checked={user[perm.key] || false}
                        onCheckedChange={(checked) => handlePermissionToggle(perm.key, checked)}
                        disabled={updatePermissions.isPending}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Status do Usu�rio */}
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 dark:bg-muted/20">
                <span className="text-sm font-medium">Usu�rio Ativo</span>
                <Switch
                  checked={user.is_active !== false}
                  onCheckedChange={(checked) => handlePermissionToggle('is_active', checked)}
                  disabled={updatePermissions.isPending}
                />
              </div>
            </div>
          </TabsContent>

          {/* Tab: Atividade */}
          <TabsContent value="activity" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-5 w-5 text-green-600" />
                <h3 className="font-medium">Informa��es de Atividade</h3>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between p-3 rounded-lg border">
                  <span className="text-sm text-muted-foreground">Conta criada</span>
                  <span className="text-sm font-medium">
                    {new Date(user.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                {user.last_login && (
                  <div className="flex justify-between p-3 rounded-lg border">
                    <span className="text-sm text-muted-foreground">�ltimo login</span>
                    <span className="text-sm font-medium">
                      {new Date(user.last_login).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                )}

                <div className="flex justify-between p-3 rounded-lg border">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <Badge variant={user.status === 'approved' ? 'default' : 'secondary'}>
                    {user.status === 'approved' ? 'Aprovado' : user.status}
                  </Badge>
                </div>

                <div className="flex justify-between p-3 rounded-lg border">
                  <span className="text-sm text-muted-foreground">N�vel de Acesso</span>
                  <Badge variant="outline">
                    N�vel {user.access_level || '7'}
                  </Badge>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

