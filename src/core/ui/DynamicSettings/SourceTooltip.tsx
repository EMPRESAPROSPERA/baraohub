/**
 * SourceTooltip - Tooltip com informações de origem
 * 
 * Exibe metadados sobre a origem da configuração (Core vs Módulo)
 */

import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { Box, Info, Package } from 'lucide-react';
import { SettingSourceInfo } from '@/core/systems/module-loader';

export interface SourceTooltipProps {
  source?: SettingSourceInfo;
}

/**
 * Tooltip com informações de origem
 * 
 * @example
 * ```tsx
 * <SourceTooltip source={{
 *   type: 'module',
 *   name: 'atendimento',
 *   portable: false,
 *   description: 'Configurações de WhatsApp'
 * }} />
 * ```
 */
export function SourceTooltip({ source }: SourceTooltipProps) {
  if (!source) return null;
  
  const isCore = source.type === 'core';
  const OriginIcon = isCore ? Box : Package;
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Info className="h-4 w-4 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <div className="space-y-2">
            <p className="font-semibold flex items-center gap-2">
              <OriginIcon className="h-4 w-4" />
              {isCore ? 'Infraestrutura Core' : 'Módulo Específico'}
            </p>
            
            <div className="space-y-1 text-xs">
              <p>
                <strong>Origem:</strong> {source.name}
              </p>
              
              {source.portable !== undefined && (
                <p>
                  <strong>Portável:</strong> {source.portable ? 'Sim (reutilizável)' : 'Não (específico)'}
                </p>
              )}
              
              <p>
                <strong>Tipo:</strong> {isCore ? 'Infraestrutura genérica' : 'Configuração de negócio'}
              </p>
            </div>
            
            {source.description && (
              <p className="text-xs text-muted-foreground border-t pt-2 mt-2">
                {source.description}
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}



