/**
 * GenericSettingsPage - Página Genérica de Settings
 * 
 * Renderiza página completa de settings baseada em configuração
 * Usa StandardPage do page-system para layout padronizado
 */

import React from 'react';
import { SettingConfig } from '../types';
import { useGenericSettings } from '../hooks/useGenericSettings';
import { useDualConfig } from '../hooks/useDualConfig';
import { GenericSettingsForm } from './GenericSettingsForm';
import { DualConfigSwitch } from './DualConfigSwitch';
import { DualConfigDisplay } from './DualConfigDisplay';
import { StandardPage } from '@/core/page-system';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Save, TestTube, RefreshCw, Info, AlertTriangle, Sparkles, Settings2 } from 'lucide-react';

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
    
    return (
      <StandardPage
        header={{
          title: config.title || 'Configurações',
          description: config.description,
          icon: config.icon,
          actions: (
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
          )
        }}
        variant="settings"
        loading={dualConfig.isLoading}
        error={dualConfig.error}
      >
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
              <CardContent className="pt-6">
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
                  <Alert className="mt-4">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>⚠️ Alterações não salvas!</strong> Clique em "Salvar Configurações Custom" para aplicar.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </StandardPage>
    );
  }

  // Renderização normal para configs sem dual mode
  return (
    <StandardPage
      header={{
        title: config.title || 'Configurações',
        description: config.description,
        icon: config.icon,
      }}
      variant="settings"
      loading={isLoading}
      error={error}
    >
      <div className="space-y-6">
        {/* Informação adicional */}
        {config.description && (
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>{config.description}</AlertDescription>
          </Alert>
        )}

        {/* Formulário */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {config.icon && <config.icon className="h-5 w-5" />}
              {config.title || 'Configurações'}
            </CardTitle>
            {config.description && (
              <CardDescription>{config.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <GenericSettingsForm
              fields={config.fields}
              values={values}
              onChange={setValue}
            />

            <Separator />

            {/* Botões de ação */}
            <div className="flex gap-3">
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
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>⚠️ Alterações não salvas!</strong> Clique em "Salvar Configurações" para aplicar.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </StandardPage>
  );
}

