/**
 * Modal de Edição/Criação de Nível de Acesso
 * Formulário completo com permissões
 */

import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Textarea } from "@/core/ui/library/textarea";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { Save, Users, X } from 'lucide-react';
import type { AccessLevelWithStats } from '../hooks/useAccessLevelManagement';
import { useAccessLevelPermissions, useUpdateAccessLevel, useUpdateLevelPermissions } from '../hooks/useAccessLevelManagement';

interface AccessLevelEditModalProps {
  level: AccessLevelWithStats | null;
  isOpen: boolean;
  onClose: () => void;
}

const AVAILABLE_PERMISSIONS = [
  { key: 'can_access_crm', label: 'Acessar CRM', description: 'Visualizar e gerenciar negócios' },
  { key: 'can_import_leads', label: 'Importar Leads', description: 'Importar leads em massa' },
  { key: 'can_mass_whatsapp', label: 'Disparo WhatsApp', description: 'Enviar mensagens em massa via WhatsApp' },
  { key: 'can_mass_email', label: 'Disparo Email', description: 'Enviar emails em massa' },
  { key: 'can_see_financial', label: 'Ver Financeiro', description: 'Acessar dados financeiros' },
  { key: 'can_see_reports', label: 'Ver Relatórios', description: 'Acessar relatórios e análises' },
  { key: 'can_see_all_deals', label: 'Ver Todos os Negócios', description: 'Visualizar negócios de toda equipe' },
  { key: 'can_create_campaigns', label: 'Criar Campanhas', description: 'Criar e gerenciar campanhas de marketing' },
  { key: 'can_access_proposals', label: 'Acessar Propostas', description: 'Visualizar e criar propostas' },
];

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#84cc16', '#10b981',
  '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#ec4899', '#f43f5e', '#6b7280', '#374151'
];

export function AccessLevelEditModal({ level, isOpen, onClose }: AccessLevelEditModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6b7280');
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});

  const { data: existingPermissions } = useAccessLevelPermissions(level?.id || null);
  const updateLevel = useUpdateAccessLevel();
  const updatePermissions = useUpdateLevelPermissions();

  // Inicializar form com dados do nível
  useEffect(() => {
    if (level) {
      setName(level.name);
      setDescription(level.description || '');
      setColor(level.color || '#6b7280');
    }
  }, [level]);

  // Inicializar permissões
  useEffect(() => {
    if (existingPermissions) {
      const permMap: Record<string, boolean> = {};
      existingPermissions.forEach(p => {
        permMap[p.permission_key] = p.is_granted;
      });
      setPermissions(permMap);
    }
  }, [existingPermissions]);

  const handleSave = async () => {
    if (!level) return;

    try {
      // Atualizar informações básicas
      await updateLevel.mutateAsync({
        id: level.id,
        data: { name, description, color }
      });

      // Atualizar permissões
      await updatePermissions.mutateAsync({
        levelId: level.id,
        permissions
      });

      onClose();
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  const togglePermission = (key: string) => {
    setPermissions(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  if (!level) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="!max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div 
              className="h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ backgroundColor: color }}
            >
              {level.id}
            </div>
            Editar Nível de Acesso
          </DialogTitle>
          <DialogDescription>
            Configure o nome, descrição, cor e permissões padrão deste nível.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Informações Básicas */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome do Nível</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Gerente Comercial"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva as responsabilidades e acessos deste nível..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Cor do Nível</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map(presetColor => (
                  <button
                    key={presetColor}
                    onClick={() => setColor(presetColor)}
                    className={`h-10 w-10 rounded-lg transition-all ${
                      color === presetColor 
                        ? 'ring-2 ring-offset-2 ring-primary scale-110' 
                        : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: presetColor }}
                    type="button"
                  />
                ))}
                <div className="flex items-center gap-2 ml-2">
                  <Input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-10 w-20 cursor-pointer"
                  />
                  <span className="text-xs text-muted-foreground font-mono">
                    {color}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Estatísticas */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">{level.user_count || 0}</span>
              <span className="text-muted-foreground">
                {level.user_count === 1 ? 'usuário' : 'usuários'} com este nível
              </span>
              {level.is_system && (
                <Badge variant="secondary" className="ml-auto">Nível do Sistema</Badge>
              )}
            </div>
          </div>

          <Separator />

          {/* Permissões */}
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-1">Permissões Padrão</h4>
              <p className="text-xs text-muted-foreground">
                Estas permissões serão aplicadas automaticamente para novos usuários deste nível
              </p>
            </div>

            <div className="grid gap-3">
              {AVAILABLE_PERMISSIONS.map(perm => (
                <div
                  key={perm.key}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 min-w-0 mr-4">
                    <div className="font-medium text-sm">{perm.label}</div>
                    <div className="text-xs text-muted-foreground">{perm.description}</div>
                  </div>
                  <Switch
                    checked={permissions[perm.key] || false}
                    onCheckedChange={() => togglePermission(perm.key)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button
            onClick={onClose}
            variant="outline"
            className="gap-2"
          >
            <X className="w-4 h-4" />
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            className="gap-2"
            disabled={updateLevel.isPending || updatePermissions.isPending}
          >
            <Save className="w-4 h-4" />
            {updateLevel.isPending || updatePermissions.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

