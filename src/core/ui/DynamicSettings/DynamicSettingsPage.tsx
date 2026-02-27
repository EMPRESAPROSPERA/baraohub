/**
 * Dynamic Settings Page - 100% Gen�rico e Port�vel
 * 
 * P�gina de configura��es completamente din�mica que carrega settings
 * automaticamente dos m�dulos registrados. Zero hardcoding, 100% reutiliz�vel.
 * 
 * Vers�o 2.0: Agora com agrupamento por categoria/m�dulo
 */

import React, { Suspense, useEffect } from 'react';
import { useModuleSettings } from '@/core/systems/module-loader';
import { initializeApp } from '@/core/systems/bootstrap';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Loader2, Package, Settings as SettingsIcon } from 'lucide-react';
import { SettingsCategory } from './SettingsCategory';
import { ModuleSummary } from './ModuleSummary';

export interface DynamicSettingsPageProps {
  /** T�tulo da p�gina */
  title?: string;
  /** Descri��o da p�gina */
  description?: string;
  /** Auto-inicializar m�dulos */
  autoInit?: boolean;
  /** Mostrar header */
  showHeader?: boolean;
  /** Classe CSS adicional */
  className?: string;
}

/**
 * P�gina de Settings 100% Din�mica
 * 
 * Carrega automaticamente as p�ginas de configura��o de todos os m�dulos registrados.
 * Renderiza em tabs autom�ticas com lazy loading.
 * 
 * @example
 * ```tsx
 * // Uso b�sico
 * <DynamicSettingsPage />
 * 
 * // Com customiza��o
 * <DynamicSettingsPage 
 *   title="Minhas Configura��es"
 *   description="Personalize seu sistema"
 * />
 * ```
 */
export function DynamicSettingsPage({
  title = 'Configura��es do Sistema',
  description = 'Gerencie as configura��es e integra��es dos m�dulos',
  autoInit = true,
  showHeader = true,
  className
}: DynamicSettingsPageProps) {
  const { settingsPages, settingsByCategory, categories, isLoading } = useModuleSettings();

  // Auto-inicializar se solicitado
  useEffect(() => {
    if (autoInit) {
      initializeApp();
    }
  }, [autoInit]);

  // Loading state
  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-screen ${className}`}>
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground dark:text-muted-foreground/70 mx-auto mb-4" />
          <p className="text-muted-foreground">Carregando configura��es...</p>
        </div>
      </div>
    );
  }

  // Sem settings
  if (!settingsPages || settingsPages.length === 0) {
    return (
      <div className={`container mx-auto py-6 ${className}`}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SettingsIcon className="h-5 w-5" />
              Configura��es
            </CardTitle>
            <CardDescription>
              Nenhuma configura��o dispon�vel no momento
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Configure m�dulos no sistema para visualizar suas configura��es aqui.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`container mx-auto py-6 space-y-6 ${className}`}>
      {/* Header */}
      {showHeader && (
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <SettingsIcon className="h-8 w-8" />
              {title}
            </h2>
            <p className="text-muted-foreground mt-2">{description}</p>
          </div>
          <Card className="px-4 py-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Package className="h-4 w-4" />
              <span>{categories.length} {categories.length === 1 ? 'm�dulo' : 'm�dulos'}</span>
              <span className="mx-2">�</span>
              <span>{settingsPages.length} {settingsPages.length === 1 ? 'configura��o' : 'configura��es'}</span>
            </div>
          </Card>
        </div>
      )}

      {/* Resumo de m�dulos - NOVO */}
      <ModuleSummary settings={settingsPages} />

      {/* Settings agrupados por categoria */}
      <div className="space-y-6">
        {categories.map((category) => (
          <SettingsCategory
            key={category}
            category={category}
            settings={settingsByCategory[category]}
            defaultOpen={true}
          />
        ))}
      </div>
    </div>
  );
}

export default DynamicSettingsPage;

