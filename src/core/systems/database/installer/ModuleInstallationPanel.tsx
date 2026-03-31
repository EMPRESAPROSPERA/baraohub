// @ts-nocheck
﻿/**
 * Painel Genérico de Instalação de Módulo
 * 
 * Componente reutilizável que fornece interface completa de instalação
 * para qualquer módulo/submódulo, seguindo o padrão do Core Database.
 */

import React from 'react';
import { Package } from 'lucide-react';
import { DatabaseConfig } from '@/core/systems/module-loader/types';
import { useModuleInstallation } from './useModuleInstallation';
import { InstallationPanel } from './InstallationPanel';
import { ProgressTracker } from './ProgressTracker';
import { InstallationWizard } from './InstallationWizard';

interface ModuleInstallationPanelProps {
  moduleId: string;
  moduleName: string;
  databaseConfig: DatabaseConfig;
  parentModuleName?: string; // Para submódulos
  isExpanded?: boolean;
  requiresCore?: boolean; // Se requer Core instalado
  dependencies?: string[]; // IDs de módulos que são dependências
}

export function ModuleInstallationPanel({
  moduleId,
  moduleName,
  databaseConfig,
  parentModuleName,
  isExpanded = false,
  requiresCore = true,
  dependencies = []
}: ModuleInstallationPanelProps) {
  const {
    migrations,
    logs,
    isRunning,
    verification,
    verify,
    clearLogs,
    install
  } = useModuleInstallation(moduleId, moduleName, databaseConfig);

  // Flag para saber se já verificou
  const hasVerified = verification !== null;
  const isInstalled = verification?.isInstalled || false;

  // Handler para instalar (com validação de pré-requisitos)
  const handleInstall = async () => {
    await install(dependencies);
  };

  // Handler para rollback (placeholder)
  const handleRollback = () => {
    if (window.confirm(`⚠️ ATENÇÃO!\n\nRemover o módulo "${moduleName}" irá deletar TODAS as suas tabelas e dados.\n\nEsta ação NÃO pode ser desfeita!\n\nDeseja continuar?`)) {
      alert('Rollback automático ainda não implementado.\n\nPara remover manualmente:\n1. Vá ao Supabase SQL Editor\n2. Execute DROP TABLE para cada tabela do módulo');
    }
  };

  return (
    <InstallationPanel
      moduleName={moduleName}
      moduleDescription={databaseConfig.description}
      moduleIcon={<Package className="h-5 w-5 text-white" />}
      parentModuleName={parentModuleName}
      migrationsCount={databaseConfig.migrations.length}
      tablesCount={databaseConfig.tables?.length}
    requiresCore={requiresCore}
      dependencies={dependencies}
      verification={verification ? {
        ...verification,
        functionsFound: [],
        hasPermissions: true,
        extensionsOk: true
      } : null}
      isVerifying={isRunning}
      onVerify={verify}
      prerequisites={requiresCore ? [
        { name: 'Core Database', met: true }
      ] : undefined}
      migrations={databaseConfig.migrations.map(mig => ({
        id: mig.id,
        name: mig.name,
        description: mig.description,
        sql: mig.sqlContent,
        category: mig.category,
        status: 'pending' as 'pending' | 'running' | 'success' | 'error' | 'skipped'
      }))}
      logs={logs}
      onClearLogs={clearLogs}
      isRunning={isRunning}
      installerTitle={`${moduleName} Installer`}
      installerDescription={`Sistema de verificação e instalação automática do módulo ${moduleName}. Clique em "Iniciar Instalação" para instalar via sistema, ou use a aba "Manual" para instalação via SQL Editor.`}
      documentationPath={undefined}
      installationActions={
        // Mostrar ações de instalação apenas quando verificou e NÃO está instalado
        hasVerified && !isInstalled ? (
          <InstallationWizard
            isRunning={isRunning}
            isInstalled={isInstalled}
            hasVerified={hasVerified}
            isModuleInstallation={false}
            moduleName={moduleName}
            onInstall={handleInstall}
            onRollback={handleRollback}
          />
        ) : undefined
      }
      progressTracker={
        (isRunning || migrations.some(m => m.status !== 'pending')) ? (
          <ProgressTracker
            migrations={migrations}
            currentStep={0}
          />
        ) : undefined
      }
    />
  );
}



