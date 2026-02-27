/**
 * Module Card Component
 * Displays information about a module with activation toggle and configuration options
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Package, Settings } from 'lucide-react';
import { type ModuleInfo, useUpdateModuleRule } from '@/core/modules/users/hooks/useModuleAccessManagement';
import { toast } from 'sonner';

interface ModuleCardProps {
  module: ModuleInfo;
  onConfigure?: (module: ModuleInfo) => void;
}

export function ModuleCard({ module, onConfigure }: ModuleCardProps) {
  const [isToggling, setIsToggling] = useState(false);
  const updateRule = useUpdateModuleRule();
  
  const isActive = module.rule?.is_active !== false;
  const statusColor = isActive ? 'default' : 'secondary';
  const statusText = isActive ? 'Ativo' : 'Inativo';

  const handleToggleActive = async (checked: boolean) => {
    setIsToggling(true);
    try {
      await updateRule.mutateAsync({
        moduleId: module.id,
        data: {
          module_name: module.name,
          allowed_levels: module.rule?.allowed_levels || [0, 1, 2, 3, 4],
          denied_roles: module.rule?.denied_roles || [],
          is_active: checked,
        },
      });
      toast.success(checked ? `Módulo ${module.name} ativado!` : `Módulo ${module.name} desativado!`);
    } catch (error) {
      console.error('Erro ao alterar status:', error);
      toast.error('Erro ao alterar status do módulo');
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <Card className={`group relative overflow-hidden transition-all duration-300 hover:shadow-xl ${
      isActive 
        ? 'border-green-200 dark:border-green-900/30' 
        : 'border-orange-200 dark:border-orange-900/30 opacity-75'
    }`}>
      {/* Status Indicator Bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${
        isActive ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-orange-400 to-orange-600'
      }`} />
      
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`mt-1 h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
              isActive 
                ? 'bg-gradient-to-br from-green-400 to-green-600 shadow-lg shadow-green-500/50' 
                : 'bg-gradient-to-br from-orange-400 to-orange-600 shadow-lg shadow-orange-500/50'
            }`}>
              <Package className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <CardTitle className="text-lg truncate mb-1">{module.name}</CardTitle>
              <CardDescription className="line-clamp-2 text-xs">
                {module.description}
              </CardDescription>
            </div>
          </div>
          <Badge 
            variant={statusColor} 
            className={`flex-shrink-0 font-semibold ${
              isActive 
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
            }`}
          >
            {statusText}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Toggle Ativar/Desativar - Destaque */}
        <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
          isActive 
            ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900/40' 
            : 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-900/40'
        }`}>
          <div className="flex-1">
            <Label 
              htmlFor={`module-${module.id}-toggle`} 
              className="cursor-pointer block"
            >
              <span className="font-semibold text-sm block">
                {isActive ? '✓ Módulo Ativo' : '✕ Módulo Inativo'}
              </span>
              <span className="text-xs text-muted-foreground block mt-1">
                {isActive ? 'Visível no sistema' : 'Oculto para todos'}
              </span>
            </Label>
          </div>
          <Switch
            id={`module-${module.id}-toggle`}
            checked={isActive}
            onCheckedChange={handleToggleActive}
            disabled={isToggling}
            className="data-[state=checked]:bg-green-600"
          />
        </div>

        {/* Informações do Módulo - Grid compacto */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-2 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Versão</p>
            <p className="font-mono text-xs font-semibold">{module.version || '1.0.0'}</p>
          </div>
          <div className="p-2 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Features</p>
            <p className="font-mono text-xs font-semibold">{module.features?.length || 0}</p>
          </div>
          <div className="p-2 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground mb-1">Menus</p>
            <p className="font-mono text-xs font-semibold">{module.menuItemsCount || 0}</p>
          </div>
        </div>

        {/* Module ID Badge */}
        <div className="flex items-center gap-2 pt-2">
          <div className="flex-1 px-3 py-2 bg-muted/30 rounded-lg">
            <p className="text-xs text-muted-foreground mb-0.5">ID do Módulo</p>
            <code className="text-xs font-mono font-semibold">{module.id}</code>
          </div>
        </div>

        {/* Botão de Configuração Avançada */}
        {onConfigure && (
          <Button
            variant="outline"
            size="sm"
            className="w-full transition-all duration-200 hover:bg-primary hover:text-primary-foreground hover:border-primary hover:shadow-md hover:scale-[1.02] active:scale-[0.98]"
            onClick={() => onConfigure(module)}
          >
            <Settings className="h-4 w-4 mr-2" />
            Configuração Avançada
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

