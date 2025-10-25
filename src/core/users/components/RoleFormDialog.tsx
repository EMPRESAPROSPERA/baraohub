import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Label } from '@/core/ui/library/label';
import { Input } from '@/core/ui/library/input';
import { Textarea } from '@/core/ui/library/textarea';
import { Button } from '@/core/ui/library/button';
import { Switch } from '@/core/ui/library/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Separator } from '@/core/ui/library/separator';
import { CustomRole, useCreateRole, useUpdateRole } from '../hooks/useRoleManagement';
import { AccessLevel, LEVEL_DESCRIPTIONS } from '../types/accessLevels';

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
    display_name: '',
    description: '',
    access_level: 7,
    can_access_crm: false,
    can_import_leads: false,
    can_mass_whatsapp: false,
    can_mass_email: false,
    can_see_financial: false,
    can_see_reports: false,
    can_see_all_deals: false,
    can_create_campaigns: false,
    can_access_proposals: false,
  });

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  useEffect(() => {
    if (role) {
      setFormData({
        name: mode === 'clone' ? '' : role.name,
        display_name: mode === 'clone' ? `${role.display_name} (Cópia)` : role.display_name,
        description: role.description || '',
        access_level: role.access_level,
        can_access_crm: role.can_access_crm,
        can_import_leads: role.can_import_leads,
        can_mass_whatsapp: role.can_mass_whatsapp,
        can_mass_email: role.can_mass_email,
        can_see_financial: role.can_see_financial,
        can_see_reports: role.can_see_reports,
        can_see_all_deals: role.can_see_all_deals,
        can_create_campaigns: role.can_create_campaigns,
        can_access_proposals: role.can_access_proposals,
      });
    } else if (mode === 'create') {
      // Reset form for new role
      setFormData({
        name: '',
        display_name: '',
        description: '',
        access_level: 7,
        can_access_crm: false,
        can_import_leads: false,
        can_mass_whatsapp: false,
        can_mass_email: false,
        can_see_financial: false,
        can_see_reports: false,
        can_see_all_deals: false,
        can_create_campaigns: false,
        can_access_proposals: false,
      });
    }
  }, [role, mode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (mode === 'edit' && role) {
        await updateRole.mutateAsync({ id: role.id, ...formData });
      } else {
        await createRole.mutateAsync(formData);
      }
      onOpenChange(false);
    } catch (error) {
      // Error is handled by the mutation
    }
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
              <Label htmlFor="name">Nome do Role (ID) *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                placeholder="ex: gerente_vendas"
                required
                disabled={mode === 'edit'} // Não permitir mudar o name no edit
                pattern="^[a-z_]+$"
                title="Apenas letras minúsculas e underscore"
              />
              <p className="text-xs text-muted-foreground">
                Identificador único (apenas letras minúsculas e underscore)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="display_name">Nome de Exibição *</Label>
              <Input
                id="display_name"
                value={formData.display_name}
                onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                placeholder="ex: Gerente de Vendas"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descreva as responsabilidades deste role..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="access_level">Nível Hierárquico *</Label>
              <Select
                value={String(formData.access_level)}
                onValueChange={(value) => setFormData({ ...formData, access_level: Number(value) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(LEVEL_DESCRIPTIONS).map(([level, desc]) => (
                    <SelectItem key={level} value={level}>
                      Nível {level} - {desc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                0 = Mais alto (SuperAdmin), 7 = Mais baixo (Sem acesso)
              </p>
            </div>
          </div>

          <Separator />

          {/* Permissões */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium mb-1">Permissões Padrão</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Defina quais permissões este role terá por padrão
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {permissions.map((perm) => (
                <div key={perm.key} className="flex items-center justify-between p-3 rounded-lg border">
                  <span className="text-sm">{perm.label}</span>
                  <Switch
                    checked={formData[perm.key as keyof typeof formData] as boolean}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, [perm.key]: checked })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Salvando...' : mode === 'edit' ? 'Salvar Alterações' : 'Criar Role'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

