// @ts-nocheck
/**
 * GenericSettingsPage - Página Genérica de Settings
 * 
 * Renderiza página completa de settings baseada em configuração
 * Otimizada para uso dentro do DynamicSettingsPage (sem StandardPage wrapper)
 */

import React from 'react';
import { SettingConfig } from '../types';
import { useGenericSettings } from '../hooks/useGenericSettings';
import { useDualConfig } from '../hooks/useDualConfig';
import { GenericSettingsForm } from './GenericSettingsForm';
import { DualConfigSwitch } from './DualConfigSwitch';
import { DualConfigDisplay } from './DualConfigDisplay';
import { Card, CardContent } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Database, RefreshCw, Save, Settings2, Sparkles, TestTube } from 'lucide-react';

interface GenericSettingsPageProps {
  config: SettingConfig;
}

/**
 * Página genérica de settings
 * 
 * Renderiza automaticamente formulário, botões de ação e feedback
 * baseado na configuração fornecida
 * 
 * Usa StandardPage do page-system para layout padronizado
 * 
 * @example
 * ```tsx
 * <GenericSettingsPage config={{
 *   id: 'supabase',
 *   category: 'sistema',
 *   fields: [...],
 *   defaultValues: {...}
 * }} />
 * ```
 */
export function GenericSettingsPage({ config }: GenericSettingsPageProps) {
  const {
    values,
    isLoading,
    error,
    setValue,
    save,
    test,
    hasChanges,
    reset
  } = useGenericSettings(config);

  const [isTesting, setIsTesting] = React.useState(false);
  
  // Dual Mode - usar se config tem dualMode
  const dualConfig = config.dualMode ? useDualConfig(
    config.id,
    config.dualMode.lovableConfig || {},
    config.defaultValues || {}
  ) : null;

  const handleTest = async () => {
    setIsTesting(true);
    try {
      await test();
    } finally {
      setIsTesting(false);
    }
  };

  // Se tem dual mode, renderizar interface dual
  if (config.dualMode && dualConfig) {
    const lovableAvailable = config.lovableSource ? Object.keys(config.lovableSource()).length > 0 : false;
    
    if (dualConfig.isLoading) {
      return (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-primary" />
        </div>
      );
    }

    if (dualConfig.error) {
      return (
        <Card className="border-destructive">
          <CardContent className="p-6">
            <p className="text-destructive">Erro: {dualConfig.error}</p>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <div className="space-y-6">
        {/* Badge de modo ativo */}
        <div className="flex justify-end">
          <Badge variant={dualConfig.activeMode === 'lovable' ? 'default' : 'secondary'}>
            {dualConfig.activeMode === 'lovable' ? (
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Lovable
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Settings2 className="h-3 w-3" />
                Custom
              </span>
            )}
          </Badge>
        </div>

        <div className="space-y-6">
          {/* Switch entre Lovable e Custom */}
          <DualConfigSwitch
            mode={dualConfig.activeMode}
            onModeChange={dualConfig.setActiveMode}
            lovableAvailable={lovableAvailable}
          />

          {/* Display dual das configurações */}
          <DualConfigDisplay
            lovableConfig={dualConfig.lovableValues}
            customConfig={dualConfig.customValues}
            activeMode={dualConfig.activeMode}
            fields={config.fields}
            onCustomChange={dualConfig.setCustomValue}
          />

          {/* Botões de ação - apenas para modo custom */}
          {dualConfig.activeMode === 'custom' && (
            <Card>
              <CardContent className="p-6">
                <div className="flex gap-3">
                  <Button
                    onClick={dualConfig.saveCustomValues}
                    disabled={!dualConfig.hasCustomChanges}
                    className="flex-1"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Salvar Configurações Custom
                  </Button>

                  {config.onTest && (
                    <Button
                      onClick={handleTest}
                      disabled={isTesting}
                      variant="outline"
                      className="flex-1"
                    >
                      {isTesting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Testando...
                        </>
                      ) : (
                        <>
                          <TestTube className="h-4 w-4 mr-2" />
                          Testar Conexão
                        </>
                      )}
                    </Button>
                  )}
                </div>

                {dualConfig.hasCustomChanges && (
                  <Card className="border-dashed bg-muted/30 mt-4">
                    <CardContent className="p-4">
                      <p className="text-sm text-muted-foreground">
                        <strong className="text-foreground">⚠️ Alterações não salvas!</strong> Clique em "Salvar Configurações Custom" para aplicar.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  // Renderização normal para configs sem dual mode
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="p-6">
          <p className="text-destructive">Erro: {error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Formulário Principal */}
      <Card className="border-l-4 border-l-blue-500">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-4 mb-4">
            {config.icon && (
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                {React.createElement(config.icon, { className: "h-6 w-6 text-white" })}
              </div>
            )}
            <div className="flex-1">
              <h3 className="text-lg font-semibold mb-1">
                {config.icon && <Database className="inline h-5 w-5 mr-2" />}
                {config.title || 'Configurações'}
              </h3>
              {config.description && (
                <p className="text-sm text-muted-foreground">{config.description}</p>
              )}
            </div>
          </div>

          <GenericSettingsForm
            fields={config.fields}
            values={values}
            onChange={setValue}
          />

          {/* Botões de ação */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={save}
              disabled={!hasChanges}
              className="flex-1"
            >
              <Save className="h-4 w-4 mr-2" />
              Salvar Configurações
            </Button>

            {config.onTest && (
              <Button
                onClick={handleTest}
                disabled={isTesting}
                variant="outline"
                className="flex-1"
              >
                {isTesting ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Testando...
                  </>
                ) : (
                  <>
                    <TestTube className="h-4 w-4 mr-2" />
                    Testar
                  </>
                )}
              </Button>
            )}

            <Button
              onClick={reset}
              disabled={!hasChanges}
              variant="outline"
            >
              Resetar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Alerta de mudanças não salvas */}
      {hasChanges && (
        <Card className="border-dashed bg-yellow-500/10 border-yellow-500/50">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">⚠️ Alterações não salvas!</strong> Clique em "Salvar Configurações" para aplicar.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

