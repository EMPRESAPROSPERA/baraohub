/**
 * Modal de Configuração de Acesso de Módulo
 * Interface para definir níveis permitidos e roles negados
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
import { Badge } from "@/core/ui/library/badge";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Separator } from "@/core/ui/library/separator";
import { Eye, Save, Shield, Users, X } from 'lucide-react';
import type { ModuleInfo } from '../hooks/useModuleAccessManagement';
import { 
  useAccessLevels, 
} from '../hooks/useAccessLevelManagement';
import {
  usePreviewModuleAccess,
  useUpdateModuleRule,
} from '../hooks/useModuleAccessManagement';

interface ModuleAccessConfigModalProps {
  module: ModuleInfo | null;
  isOpen: boolean;
  onClose: () => void;
}

const AVAILABLE_ROLES = [
  'superadmin', 'admin', 'supervisor', 'marketing', 
  'vendedor', 'parceiro', 'indicador'
];

export function ModuleAccessConfigModal({ 
  module, 
  isOpen, 
  onClose 
}: ModuleAccessConfigModalProps) {
  const [allowedLevels, setAllowedLevels] = useState<number[]>([]);
  const [deniedRoles, setDeniedRoles] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  const { data: levels } = useAccessLevels();
  const updateRule = useUpdateModuleRule();
  
  // Preview de acesso
  const { data: preview } = usePreviewModuleAccess(
    allowedLevels.length > 0 ? { allowed_levels: allowedLevels, denied_roles: deniedRoles } : null
  );

  // Inicializar com regra existente
  useEffect(() => {
    if (module?.rule) {
      setAllowedLevels(module.rule.allowed_levels || []);
      setDeniedRoles(module.rule.denied_roles || []);
      setIsActive(module.rule.is_active);
    } else {
      // Padrão: todos os níveis exceto 7 (sem acesso)
      setAllowedLevels([0, 1, 2, 3, 4, 5, 6]);
      setDeniedRoles([]);
      setIsActive(true);
    }
  }, [module]);

  const toggleLevel = (levelId: number) => {
    setAllowedLevels(prev =>
      prev.includes(levelId)
        ? prev.filter(id => id !== levelId)
        : [...prev, levelId].sort((a, b) => a - b)
    );
  };

  const toggleRole = (role: string) => {
    setDeniedRoles(prev =>
      prev.includes(role)
        ? prev.filter(r => r !== role)
        : [...prev, role]
    );
  };

  const handleSave = async () => {
    if (!module) return;

    try {
      await updateRule.mutateAsync({
        moduleId: module.id,
        data: {
          module_name: module.name,
          allowed_levels: allowedLevels,
          denied_roles: deniedRoles,
          is_active: isActive,
        },
      });
      onClose();
    } catch (error) {
      console.error('Erro ao salvar:', error);
    }
  };

  if (!module) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="!max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Configurar Acesso: {module.name}
          </DialogTitle>
          <DialogDescription>
            Defina quais níveis de acesso podem visualizar este módulo e quais roles são negados.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Status */}
          <div className="flex items-center justify-between p-4 rounded-lg border bg-card">
            <div className="space-y-0.5">
              <Label htmlFor="active-switch" className="text-base">
                Regra Ativa
              </Label>
              <p className="text-sm text-muted-foreground">
                Quando inativa, todos os usuários podem acessar o módulo
              </p>
            </div>
            <Switch
              id="active-switch"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>

          <Separator />

          {/* Níveis Permitidos */}
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-1">Níveis Permitidos</h4>
              <p className="text-xs text-muted-foreground">
                Selecione quais níveis de acesso podem visualizar este módulo
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {levels?.map(level => {
                const isSelected = allowedLevels.includes(level.id);
                return (
                  <button
                    key={level.id}
                    onClick={() => toggleLevel(level.id)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    type="button"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                        style={{ backgroundColor: level.color || '#6b7280' }}
                      >
                        {level.id}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{level.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {level.description}
                        </div>
                      </div>
                      {isSelected && (
                        <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                          <svg className="w-3 h-3 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Roles Negados */}
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-1">Roles Específicos Negados</h4>
              <p className="text-xs text-muted-foreground">
                Mesmo que o nível permita, estes roles serão bloqueados
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {AVAILABLE_ROLES.map(role => {
                const isDenied = deniedRoles.includes(role);
                return (
                  <button
                    key={role}
                    onClick={() => toggleRole(role)}
                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                      isDenied
                        ? 'border-destructive bg-destructive/10 text-destructive'
                        : 'border-border hover:border-destructive/50'
                    }`}
                    type="button"
                  >
                    {role}
                    {isDenied && ' ✕'}
                  </button>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Preview */}
          {preview && (
            <div className="p-4 rounded-lg border bg-muted/50 space-y-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-muted-foreground" />
                <h4 className="font-semibold text-sm">Preview de Acesso</h4>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-background">
                  <Users className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                  <div className="text-2xl font-bold">{preview.total_users}</div>
                  <div className="text-xs text-muted-foreground">Total</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                  <Users className="w-5 h-5 mx-auto mb-1 text-green-600" />
                  <div className="text-2xl font-bold text-green-600">{preview.with_access}</div>
                  <div className="text-xs text-muted-foreground">Com Acesso</div>
                </div>
                <div className="text-center p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <Users className="w-5 h-5 mx-auto mb-1 text-red-600" />
                  <div className="text-2xl font-bold text-red-600">{preview.without_access}</div>
                  <div className="text-xs text-muted-foreground">Sem Acesso</div>
                </div>
              </div>
            </div>
          )}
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
            disabled={updateRule.isPending || allowedLevels.length === 0}
          >
            <Save className="w-4 h-4" />
            {updateRule.isPending ? 'Salvando...' : 'Salvar Regra'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

