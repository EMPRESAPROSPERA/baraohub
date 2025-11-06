/**
 * Dynamic Settings Page - 100% Genérico e Portável
 * 
 * Página de configurações completamente dinâmica que carrega settings
 * automaticamente dos módulos registrados. Zero hardcoding, 100% reutilizável.
 * 
 * Versão 2.0: Agora com agrupamento por categoria/módulo
 */

import React, { Suspense, useEffect } from 'react';
import { useModuleSettings } from '@/core/systems/module-loader';
import { initializeApp } from '@/core/systems/bootstrap';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Loader2, Settings as SettingsIcon, Package } from 'lucide-react';
import { SettingsCategory } from './SettingsCategory';
import { ModuleSummary } from './ModuleSummary';

export interface DynamicSettingsPageProps {
  /** Título da página */
  title?: string;
  /** Descrição da página */
  description?: string;
  /** Auto-inicializar módulos */
  autoInit?: boolean;
  /** Mostrar header */
  showHeader?: boolean;
  /** Classe CSS adicional */
  className?: string;
}

/**
 * Página de Settings 100% Dinâmica
 * 
 * Carrega automaticamente as páginas de configuração de todos os módulos registrados.
 * Renderiza em tabs automáticas com lazy loading.
 * 
 * @example
 * ```tsx
 * // Uso básico
 * <DynamicSettingsPage />
 * 
 * // Com customização
 * <DynamicSettingsPage 
 *   title="Minhas Configurações"
 *   description="Personalize seu sistema"
 * />
 * ```
 */
export function DynamicSettingsPage({
  title = 'Configurações do Sistema',
  description = 'Gerencie as configurações e integrações dos módulos',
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
          <p className="text-muted-foreground">Carregando configurações...</p>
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
              Configurações
            </CardTitle>
            <CardDescription>
              Nenhuma configuração disponível no momento
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Configure módulos no sistema para visualizar suas configurações aqui.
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
              <span>{categories.length} {categories.length === 1 ? 'módulo' : 'módulos'}</span>
              <span className="mx-2">•</span>
              <span>{settingsPages.length} {settingsPages.length === 1 ? 'configuração' : 'configurações'}</span>
            </div>
          </Card>
        </div>
      )}

      {/* Resumo de módulos - NOVO */}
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

