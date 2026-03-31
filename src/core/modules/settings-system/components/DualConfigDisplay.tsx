// @ts-nocheck
/**
 * DualConfigDisplay - Exibe configura��es Lovable e Custom lado a lado
 * 
 * Mostra ambas as configura��es com indica��o visual de qual est� ativa
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { SettingField } from '../types';
import { GenericSettingsForm } from './GenericSettingsForm';
import { LovableConfigField } from './LovableConfigField';
import { Database, Key, Link as LinkIcon, Lock, Server, Settings2, Sparkles } from 'lucide-react';

export interface DualConfigDisplayProps {
  /** Configura��es do Lovable (read-only) */
  lovableConfig: Record<string, unknown>;
  
  /** Configura��es customizadas (edit�vel) */
  customConfig: Record<string, unknown>;
  
  /** Modo ativo */
  activeMode: 'lovable' | 'custom';
  
  /** Campos para renderizar */
  fields: SettingField[];
  
  /** Callback ao mudar valor custom */
  onCustomChange: (name: string, value: unknown) => void;
}

/**
 * Exibe configura��es Lovable e Custom lado a lado
 * 
 * @example
 * ```tsx
 * <DualConfigDisplay
 *   lovableConfig={lovableValues}
 *   customConfig={customValues}
 *   activeMode="lovable"
 *   fields={fields}
 *   onCustomChange={setCustomValue}
 * />
 * ```
 */
export function DualConfigDisplay({
  lovableConfig,
  customConfig,
  activeMode,
  fields,
  onCustomChange
}: DualConfigDisplayProps) {
  // Agrupar campos por categoria
  const mainFields = ['url', 'anon_key', 'project_ref'];
  const apiFields = ['rest_url', 'auth_url', 'storage_url', 'realtime_url', 'functions_url'];
  const metaFields = ['region', 'environment', 'managed_by'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Configura��es Lovable (read-only) - MELHORADO */}
      <Card 
        className={`transition-all ${
          activeMode === 'lovable' 
            ? 'ring-2 ring-primary shadow-lg' 
            : 'opacity-60 hover:opacity-80'
        }`}
      >
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="mb-2">
              <Sparkles className="h-3 w-3 mr-1" />
              Lovable
            </Badge>
            <Badge variant="secondary" className="mb-2">
              <Lock className="h-3 w-3 mr-1" />
              Somente Leitura
            </Badge>
          </div>
          <CardTitle className="flex items-center gap-2">
            Configura��es Autom�ticas
          </CardTitle>
          <CardDescription>
            Geradas e gerenciadas automaticamente pelo Lovable
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Configura��es Principais */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <Database className="h-4 w-4" />
              Configura��es Principais
            </div>
            
            <LovableConfigField
              label="URL do Projeto"
              value={lovableConfig.url || ''}
              type="url"
              description="URL base do projeto Supabase"
              highlighted={activeMode === 'lovable'}
            />
            
            <LovableConfigField
              label="Project Reference"
              value={lovableConfig.project_ref || ''}
              description="Identificador �nico do projeto"
              highlighted={activeMode === 'lovable'}
            />
            
            <LovableConfigField
              label="Chave An�nima (anon/public)"
              value={lovableConfig.anon_key || ''}
              sensitive
              type="key"
              description="Chave p�blica para opera��es an�nimas"
              highlighted={activeMode === 'lovable'}
            />
          </div>

          <Separator />

          {/* APIs e Endpoints */}
          {lovableConfig.rest_url && (
            <>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <LinkIcon className="h-4 w-4" />
                  Endpoints de API
                </div>
                
                <LovableConfigField
                  label="REST API"
                  value={lovableConfig.rest_url || ''}
                  type="url"
                  description="Endpoint para opera��es REST"
                />
                
                <LovableConfigField
                  label="Auth API"
                  value={lovableConfig.auth_url || ''}
                  type="url"
                  description="Endpoint para autentica��o"
                />
                
                <LovableConfigField
                  label="Storage API"
                  value={lovableConfig.storage_url || ''}
                  type="url"
                  description="Endpoint para armazenamento"
                />
                
                <LovableConfigField
                  label="Realtime API"
                  value={lovableConfig.realtime_url || ''}
                  type="url"
                  description="Endpoint WebSocket para realtime"
                />
                
                <LovableConfigField
                  label="Functions API"
                  value={lovableConfig.functions_url || ''}
                  type="url"
                  description="Endpoint para Edge Functions"
                />
              </div>

              <Separator />
            </>
          )}

          {/* Metadados */}
          {lovableConfig.region && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <Server className="h-4 w-4" />
                Informa��es do Ambiente
              </div>
              
              <LovableConfigField
                label="Regi�o"
                value={lovableConfig.region || 'us-east-1'}
                description="Regi�o do datacenter"
              />
              
              <LovableConfigField
                label="Ambiente"
                value={lovableConfig.environment || 'production'}
                description="Tipo de ambiente"
              />
              
              <LovableConfigField
                label="Gerenciado Por"
                value={lovableConfig.managed_by || 'Lovable'}
                description="Plataforma de gerenciamento"
              />
            </div>
          )}
          
          {/* Status ativo */}
          {activeMode === 'lovable' && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
              <p className="text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span><strong>Ativo:</strong> Usando estas configura��es</span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Configura��es Custom (edit�vel) */}
      <Card 
        className={`transition-all ${
          activeMode === 'custom' 
            ? 'ring-2 ring-orange-500 shadow-lg' 
            : 'opacity-60 hover:opacity-80'
        }`}
      >
        <CardHeader>
          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="mb-2">
              <Settings2 className="h-3 w-3 mr-1" />
              Custom
            </Badge>
            {activeMode === 'custom' && (
              <Badge variant="default" className="mb-2 bg-orange-500">
                Edit�vel
              </Badge>
            )}
          </div>
          <CardTitle className="flex items-center gap-2">
            Configura��es Personalizadas
          </CardTitle>
          <CardDescription>
            Configura��es manuais que voc� pode editar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GenericSettingsForm
            fields={fields}
            values={customConfig}
            onChange={onCustomChange}
            disabled={activeMode !== 'custom'}
          />
          
          {activeMode === 'custom' && (
            <div className="mt-4 p-3 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-md">
              <p className="text-sm text-orange-700 dark:text-orange-300 flex items-center gap-2">
                <Settings2 className="h-4 w-4" />
                <span><strong>Ativo:</strong> Usando estas configura��es</span>
              </p>
            </div>
          )}
          
          {activeMode !== 'custom' && (
            <div className="mt-4 p-3 bg-muted/30 dark:bg-muted/20 dark:bg-gray-900/20 border border-border/60 dark:border-border/40 dark:border-gray-800 rounded-md">
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 dark:text-gray-400">
                Ative o modo Custom no switch acima para editar estas configura��es
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

