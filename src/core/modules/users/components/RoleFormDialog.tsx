import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { Textarea } from "@/core/ui/library/textarea";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Separator } from "@/core/ui/library/separator";
import { CustomRole, useCreateRole, useUpdateRole } from '../hooks/useRoleManagement';

interface RoleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: CustomRole | null;
  mode: 'create' | 'edit' | 'clone';
}

export const RoleFormDialog: React.FC<RoleFormDialogProps> = ({
  open,
  onOpenChange,
  role,
  mode
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    access_level: 2, // Padrão: Manager (nível 2)
    is_custom: false, // Padrão: role não-custom
    permissions: {} as Record<string, boolean>,
  });

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  useEffect(() => {
    if (role) {
      setFormData({
        name: mode === 'clone' ? '' : role.name,
        description: role.description || '',
        access_level: role.access_level,
        is_custom: role.is_custom,
        permissions: role.permissions || {},
      });
    } else if (mode === 'create') {
      // Reset form for new role
      setFormData({
        name: '',
        description: '',
        access_level: 2, // Manager por padrão
        is_custom: false,
        permissions: {},
      });
    }
  }, [role, mode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const dataToSubmit = {
        ...formData,
        // Se não for custom, permissions deve ser null
        permissions: formData.is_custom ? formData.permissions : null,
      };

      if (mode === 'edit' && role) {
        await updateRole.mutateAsync({ id: role.id, ...dataToSubmit });
      } else {
        await createRole.mutateAsync({ ...dataToSubmit, is_system: false });
      }
      onOpenChange(false);
    } catch (error) {
      // Error is handled by the mutation
    }
  };

  // Atualizar permissão específica
  const handlePermissionChange = (key: string, value: boolean) => {
    setFormData({
      ...formData,
      permissions: {
        ...formData.permissions,
        [key]: value,
      },
    });
  };

  const permissions = [
    { key: 'can_access_crm', label: 'Acessar CRM' },
    { key: 'can_import_leads', label: 'Importar Leads' },
    { key: 'can_mass_whatsapp', label: 'Disparo WhatsApp em Massa' },
    { key: 'can_mass_email', label: 'Disparo Email em Massa' },
    { key: 'can_see_financial', label: 'Visualizar Área Financeira' },
    { key: 'can_see_reports', label: 'Visualizar Relatórios' },
    { key: 'can_see_all_deals', label: 'Ver Todos os Negócios' },
    { key: 'can_create_campaigns', label: 'Criar Campanhas' },
    { key: 'can_access_proposals', label: 'Acessar Propostas' },
  ];

  const isLoading = createRole.isPending || updateRole.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' && 'Criar Novo Role'}
            {mode === 'edit' && 'Editar Role'}
            {mode === 'clone' && 'Clonar Role'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'create' && 'Crie um novo role customizado com permissões específicas'}
            {mode === 'edit' && 'Modifique as configurações e permissões do role'}
            {mode === 'clone' && 'Crie uma cópia do role com as mesmas permissões'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Informações Básicas */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Role *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                placeholder="ex: gerente_comercial"
                required
                disabled={mode === 'edit' || role?.is_system} // Não editar se for sistema
                pattern="^[a-z_]+$"
                title="Apenas letras minúsculas e underscore"
              />
              <p className="text-xs text-muted-foreground">
                Identificador único (apenas letras minúsculas e underscore)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva as responsabilidades deste role..."
                rows={3}
                disabled={role?.is_system}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="access_level">Nível de Acesso *</Label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  id="access_level"
                  min={2}
                  max={10}
                  value={formData.access_level}
                  onChange={(e) => setFormData({ ...formData, access_level: Number(e.target.value) })}
                  disabled={role?.is_system}
                  className="flex-1"
                />
                <span className="font-mono text-lg font-bold w-12 text-center">
                  {formData.access_level}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {formData.access_level === 2 ? '🟢 Manager (padrão)' 
                 : formData.access_level === 3 ? '🔵 User' 
                 : formData.access_level <= 1 ? '🔴 Reservado (Admin)' 
                 : '⚪ Custom'}
                <br />
                Menor número = mais acesso. Níveis 0-1 são reservados para SuperAdmin/Admin.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                <div>
                  <Label htmlFor="is_custom" className="cursor-pointer">Role Customizado</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Role custom verifica permissões específicas. Role padrão aprova automaticamente.
                  </p>
                </div>
                <Switch
                  id="is_custom"
                  checked={formData.is_custom}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_custom: checked })}
                  disabled={role?.is_system}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Permissões (só aparecem se is_custom = true) */}
          {formData.is_custom && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium mb-1">Permissões Específicas</h3>
                <p className="text-xs text-muted-foreground mb-4">
                  Defina quais permissões este role terá. Roles não-custom têm todas as permissões do nível automaticamente.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {permissions.map((perm) => (
                  <div key={perm.key} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                    <span className="text-sm">{perm.label}</span>
                    <Switch
                      checked={formData.permissions[perm.key] === true}
                      onCheckedChange={(checked) => handlePermissionChange(perm.key, checked)}
                      disabled={role?.is_system}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {!formData.is_custom && (
            <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-800 dark:text-blue-300">
                ℹ️ <strong>Role Padrão</strong>: Este role terá todas as permissões do nível {formData.access_level} automaticamente. Não é necessário definir permissões específicas.
              </p>
            </div>
          )}

          {role?.is_system && (
            <div className="p-4 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800">
              <p className="text-sm text-orange-800 dark:text-orange-300">
                ⚠️ <strong>Role de Sistema</strong>: Este role é protegido e não pode ser editado ou deletado.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading || role?.is_system}>
              {isLoading ? 'Salvando...' : mode === 'edit' ? 'Salvar Alterações' : 'Criar Role'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

