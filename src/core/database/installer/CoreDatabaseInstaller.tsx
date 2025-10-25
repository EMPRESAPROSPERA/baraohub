import React, { useEffect } from 'react';
import { useInstallation } from './useInstallation';
import { VerificationPanel } from './VerificationPanel';
import { ProgressTracker } from './ProgressTracker';
import { ManualInstallationGuide } from './ManualInstallationGuide';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Database, Code, Wand2 } from 'lucide-react';

export const CoreDatabaseInstaller: React.FC = () => {
  const {
    migrations,
    currentStep,
    logs,
    isRunning,
    verification,
    verify,
    install,
    rollback,
    clearLogs,
  } = useInstallation();

  // Verificar automaticamente ao carregar
  useEffect(() => {
    verify();
  }, []);

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <Alert className="border-blue-200 bg-blue-50">
        <Database className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>Core Database Installer</strong> - Sistema de verificação e instalação do banco de dados do Core.
          Use a aba "Manual" para copiar e executar SQL, depois use "Verificar" para validar.
        </AlertDescription>
      </Alert>

      {/* Tabs: Verificação vs Manual */}
      <Tabs defaultValue="verify" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200">
          <TabsTrigger value="verify" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Verificar Status
          </TabsTrigger>
          <TabsTrigger value="manual" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            Instalação Manual
          </TabsTrigger>
        </TabsList>

        {/* Tab: Verificação */}
        <TabsContent value="verify" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coluna Esquerda: Verificação */}
            <div>
              <VerificationPanel
                verification={verification}
                isVerifying={isRunning}
                onVerify={verify}
              />
            </div>

            {/* Coluna Direita: Progress Tracker */}
            <div>
              <ProgressTracker
                migrations={migrations}
                currentStep={currentStep}
              />
            </div>
          </div>
        </TabsContent>

        {/* Tab: Manual */}
        <TabsContent value="manual" className="mt-6">
          <ManualInstallationGuide />
        </TabsContent>
      </Tabs>
    </div>
  );
};




import { VerificationPanel } from './VerificationPanel';
import { ProgressTracker } from './ProgressTracker';
import { ManualInstallationGuide } from './ManualInstallationGuide';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Database, Code, Wand2 } from 'lucide-react';

export const CoreDatabaseInstaller: React.FC = () => {
  const {
    migrations,
    currentStep,
    logs,
    isRunning,
    verification,
    verify,
    install,
    rollback,
    clearLogs,
  } = useInstallation();

  // Verificar automaticamente ao carregar
  useEffect(() => {
    verify();
  }, []);

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <Alert className="border-blue-200 bg-blue-50">
        <Database className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>Core Database Installer</strong> - Sistema de verificação e instalação do banco de dados do Core.
          Use a aba "Manual" para copiar e executar SQL, depois use "Verificar" para validar.
        </AlertDescription>
      </Alert>

      {/* Tabs: Verificação vs Manual */}
      <Tabs defaultValue="verify" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200">
          <TabsTrigger value="verify" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Verificar Status
          </TabsTrigger>
          <TabsTrigger value="manual" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            Instalação Manual
          </TabsTrigger>
        </TabsList>

        {/* Tab: Verificação */}
        <TabsContent value="verify" className="space-y-6 mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coluna Esquerda: Verificação */}
            <div>
              <VerificationPanel
                verification={verification}
                isVerifying={isRunning}
                onVerify={verify}
              />
            </div>

            {/* Coluna Direita: Progress Tracker */}
            <div>
              <ProgressTracker
                migrations={migrations}
                currentStep={currentStep}
              />
            </div>
          </div>
        </TabsContent>

        {/* Tab: Manual */}
        <TabsContent value="manual" className="mt-6">
          <ManualInstallationGuide />
        </TabsContent>
      </Tabs>
    </div>
  );
};

