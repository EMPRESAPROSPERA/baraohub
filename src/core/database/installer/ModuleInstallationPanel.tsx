/**
 * Painel Genérico de Instalação de Módulo
 * 
 * Componente reutilizável que fornece interface completa de instalação
 * para qualquer módulo/submódulo, seguindo o padrão do Core Database.
 */

import React from 'react';
import { Package } from 'lucide-react';
import { DatabaseConfig } from '@/core/module-loader/types';
import { useModuleInstallation } from './useModuleInstallation';
import { InstallationPanel } from './InstallationPanel';
import { ProgressTracker } from './ProgressTracker';

interface ModuleInstallationPanelProps {
  moduleId: string;
  moduleName: string;
  databaseConfig: DatabaseConfig;
  parentModuleName?: string; // Para submódulos
  isExpanded?: boolean;
}

export function ModuleInstallationPanel({
  moduleId,
  moduleName,
  databaseConfig,
  parentModuleName,
  isExpanded = false
}: ModuleInstallationPanelProps) {
  const {
    migrations,
    logs,
    isRunning,
    verification,
    verify,
    clearLogs
  } = useModuleInstallation(moduleId, moduleName, databaseConfig);

  return (
    <InstallationPanel
      moduleName={moduleName}
      moduleDescription={databaseConfig.description}
      moduleIcon={<Package className="h-5 w-5 text-white" />}
      parentModuleName={parentModuleName}
      migrationsCount={databaseConfig.migrations.length}
      tablesCount={databaseConfig.tables?.length}
      requiresCore={databaseConfig.requiresCore}
      verification={verification}
      isVerifying={isRunning}
      onVerify={verify}
      prerequisites={databaseConfig.requiresCore ? [
        { name: 'Core Database', met: true }
      ] : undefined}
      migrations={databaseConfig.migrations.map(mig => ({
        id: mig.id,
        name: mig.name,
        description: mig.description,
        sql: mig.sqlContent,
        category: mig.category,
        status: mig.status as 'pending' | 'running' | 'success' | 'error' | 'skipped'
      }))}
      logs={logs}
      onClearLogs={clearLogs}
      isRunning={isRunning}
      installerTitle={`${moduleName} Installer`}
      installerDescription={`Sistema de verificação e instalação do módulo ${moduleName}. Use a aba "Manual" para copiar e executar SQL, depois use "Verificar" para validar.`}
      documentationPath={databaseConfig.documentation || undefined}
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



