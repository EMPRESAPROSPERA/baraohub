/**
 * ModuleSummary - Resumo visual das configurações por módulo
 * 
 * Card que exibe visão geral de quantas configs vêm do Core vs Módulos
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { SettingsPageConfig } from '@/core/systems/module-loader';
import { getModuleColors, getSourceIcon } from './moduleHelpers';
import { BarChart3, Box, Package } from 'lucide-react';

export interface ModuleSummaryProps {
  settings: SettingsPageConfig[];
}

/**
 * Resumo visual das configurações
 * 
 * Mostra:
 * - Total de configurações
 * - Quantas do Core
 * - Quantas de Módulos
 * - Breakdown por módulo individual
 * 
 * @example
 * ```tsx
 * <ModuleSummary settings={settingsPages} />
 * ```
 */
export function ModuleSummary({ settings }: ModuleSummaryProps) {
  // Contar por tipo
  const coreCount = settings.filter(s => s.source?.type === 'core').length;
  const moduleCount = settings.filter(s => s.source?.type === 'module').length;
  
  // Agrupar por módulo individual
  const byModule = settings.reduce((acc, setting) => {
    const name = setting.source?.name || 'unknown';
    if (!acc[name]) {
      acc[name] = {
        count: 0,
        type: setting.source?.type || 'module',
        colors: setting.source?.colors,
        icon: setting.source?.sourceIcon
      };
    }
    acc[name].count++;
    return acc;
  }, {} as Record<string, { count: number; type: 'core' | 'module'; colors?: unknown; icon?: unknown }>);

  return (
    <Card className="border-2 bg-gradient-to-br from-background to-muted/20">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Visão Geral das Configurações
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Total */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
            <div className="p-2 rounded-lg bg-primary/10">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-2xl font-bold">{settings.length}</p>
            </div>
          </div>
          
          {/* Core */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900">
              <Box className="h-5 w-5 text-blue-700 dark:text-blue-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Core</p>
              <p className="text-2xl font-bold">{coreCount}</p>
            </div>
          </div>
          
          {/* Módulos */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900">
              <Package className="h-5 w-5 text-green-700 dark:text-green-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Módulos</p>
              <p className="text-2xl font-bold">{moduleCount}</p>
            </div>
          </div>
          
          {/* Por módulo individual */}
          {Object.entries(byModule)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, info]) => {
              const colors = getModuleColors(
                { type: info.type, name, colors: info.colors },
                name
              );
              const ModuleIcon = info.icon || getSourceIcon({ type: info.type, sourceIcon: info.icon });
              
              return (
                <div key={name} className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                  <div className={`p-2 rounded-lg ${colors.icon}`}>
                    <ModuleIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground truncate">{name}</p>
                    <p className="text-2xl font-bold">{info.count}</p>
                  </div>
                </div>
              );
            })}
        </div>
      </CardContent>
    </Card>
  );
}



