/**
 * Card de Módulo com Regras de Acesso
 * Exibe informações do módulo e suas permissões
 */

import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { CheckCircle2, Package, Settings, XCircle } from 'lucide-react';
import type { ModuleInfo } from '../hooks/useModuleAccessManagement';
import { useAccessLevels } from '../hooks/useAccessLevelManagement';

interface ModuleAccessCardProps {
  module: ModuleInfo;
  onConfigure: (module: ModuleInfo) => void;
}

export function ModuleAccessCard({ module, onConfigure }: ModuleAccessCardProps) {
  const { data: levels } = useAccessLevels();

  const getAllowedLevelNames = () => {
    if (!module.rule || !levels) return [];
    return module.rule.allowed_levels
      .map(levelId => levels.find(l => l.id === levelId))
      .filter(Boolean)
      .slice(0, 3); // Mostrar apenas 3 primeiros
  };

  const allowedLevels = getAllowedLevelNames();
  const hasMoreLevels = module.rule && module.rule.allowed_levels.length > 3;

  return (
    <Card className="group hover:shadow-lg transition-all duration-200 relative overflow-hidden">
      <div className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center flex-shrink-0">
              <Package className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold truncate">{module.name}</h3>
              <p className="text-sm text-muted-foreground line-clamp-1">
                {module.description || 'Sem descrição'}
              </p>
            </div>
          </div>
          
          {module.rule?.is_active ? (
            <Badge variant="default" className="gap-1 flex-shrink-0">
              <CheckCircle2 className="w-3 h-3" />
              Ativa
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1 flex-shrink-0">
              <XCircle className="w-3 h-3" />
              Inativa
            </Badge>
          )}
        </div>

        {/* Regra Info */}
        {module.hasRule && module.rule ? (
          <div className="space-y-3">
            {/* Níveis Permitidos */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Níveis Permitidos
              </p>
              <div className="flex flex-wrap gap-2">
                {allowedLevels.map(level => (
                  <Badge
                    key={level!.id}
                    variant="outline"
                    className="gap-1.5"
                    style={{
                      borderColor: level!.color || '#6b7280',
                      color: level!.color || '#6b7280'
                    }}
                  >
                    <div
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: level!.color || '#6b7280' }}
                    />
                    {level!.name}
                  </Badge>
                ))}
                {hasMoreLevels && (
                  <Badge variant="secondary">
                    +{module.rule.allowed_levels.length - 3} mais
                  </Badge>
                )}
              </div>
            </div>

            {/* Roles Negados */}
            {module.rule.denied_roles && module.rule.denied_roles.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Roles Negados
                </p>
                <div className="flex flex-wrap gap-2">
                  {module.rule.denied_roles.map(role => (
                    <Badge key={role} variant="destructive" className="text-xs">
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 bg-muted/50 rounded-lg border border-dashed">
            <p className="text-sm text-muted-foreground text-center">
              Sem regras configuradas - Acesso livre
            </p>
          </div>
        )}

        {/* Action */}
        <Button
          onClick={() => onConfigure(module)}
          variant="outline"
          className="w-full gap-2"
        >
          <Settings className="w-4 h-4" />
          Configurar Acesso
        </Button>
      </div>

      {/* Subtle gradient */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 blur-3xl pointer-events-none" />
    </Card>
  );
}

