import React, { useEffect, useMemo, useState } from 'react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Database, Info, Package, CheckCircle } from 'lucide-react';
import { useInstallation } from '@/core/database/installer/useInstallation';
import { VerificationPanel } from '@/core/database/installer/VerificationPanel';
import { ProgressTracker } from '@/core/database/installer/ProgressTracker';
import { InstallationWizard } from '@/core/database/installer/InstallationWizard';
import { ManualInstallationGuide } from '@/core/database/installer/ManualInstallationGuide';
import { ModuleInstallationPanel } from '@/core/database/installer/ModuleInstallationPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { useModules } from '@/core/module-loader/hooks/useModules';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Card } from '@/core/ui/library/card';

export default function InstallationPage() {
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
    fixAllIssues,
  } = useInstallation();

  const modules = useModules();

  // Estado para controlar seleção nas 3 colunas
  const [selectedSuperModule, setSelectedSuperModule] = useState<string>('core');
  const [selectedSubmodule, setSelectedSubmodule] = useState<string | null>(null);

  // Processar super módulos e submódulos
  const { superModules, submodulesMap } = useMemo(() => {
    const superMods: Array<{
      id: string;
      name: string;
      hasSubmodules: boolean;
      database?: typeof modules[0]['database'];
    }> = [];
    
    const subsMap = new Map<string, Array<{
      id: string;
      name: string;
      database: typeof modules[0]['database'];
      parentName: string;
    }>>();

    // Sempre incluir Core primeiro
    superMods.push({
      id: 'core',
      name: 'Core Database',
      hasSubmodules: false
    });
    subsMap.set('core', []);

    // Processar módulos
    modules.forEach(m => {
      if (m.database && m.database.hasMigrations) {
        // Verificar se tem submódulos
        if (m.database.submodules && m.database.submodules.length > 0) {
          // É um super módulo
          superMods.push({
            id: m.id,
            name: m.name,
            hasSubmodules: true,
            database: m.database
          });

          // Adicionar submódulos ao map
          const subs = m.database.submodules.map(sub => ({
            id: `${m.id}-${sub.id}`,
            name: sub.name,
            database: sub.config,
            parentName: m.name
          }));
          subsMap.set(m.id, subs);
        } else {
          // Módulo simples
          superMods.push({
            id: m.id,
            name: m.name,
            hasSubmodules: false,
            database: m.database
          });
          subsMap.set(m.id, []);
        }
      }
    });

    return { superModules: superMods, submodulesMap: subsMap };
  }, [modules]);

  // Definir submódulo inicial quando super módulo muda
  useEffect(() => {
    const subs = submodulesMap.get(selectedSuperModule) || [];
    if (subs.length > 0) {
      setSelectedSubmodule(subs[0].id);
    } else {
      setSelectedSubmodule(null);
    }
  }, [selectedSuperModule, submodulesMap]);

  const isCoreInstalled = verification?.isInstalled || false;
  const currentSubmodules = submodulesMap.get(selectedSuperModule) || [];

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-slate-50 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-slate-200/60">
      {/* Header */}
      <div className="border-b border-slate-200/60 bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-blue-600" />
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Instalação de Módulos
              </h1>
              <p className="text-sm text-slate-600">
                Gerencie a instalação do Core Database e módulos do sistema
              </p>
            </div>
          </div>
          {/* Status Badge */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-500">Core Database</div>
              <Badge variant={isCoreInstalled ? "default" : "outline"} className={isCoreInstalled ? "bg-green-600" : "bg-orange-600 text-white"}>
                {isCoreInstalled ? "✓ Instalado" : "⚠ Não Instalado"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Layout de 3 Colunas */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA 1: Super Módulos - 200px */}
        <div className="w-[200px] border-r border-slate-200/60 flex-shrink-0 bg-white/50">
          <ScrollArea className="h-full">
            <div className="p-3 space-y-1">
              {superModules.map((superMod) => {
                const isActive = selectedSuperModule === superMod.id;
                const subs = submodulesMap.get(superMod.id) || [];
                const count = subs.length || (superMod.database?.migrations.length || 0);
                
                return (
                  <Button
                    key={superMod.id}
                    variant="ghost"
                    className={`
                      w-full justify-start h-auto py-2 px-3 text-sm rounded-lg transition-all
                      ${isActive
                        ? 'bg-primary/10 text-primary font-medium hover:bg-primary/20'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }
                    `}
                    onClick={() => setSelectedSuperModule(superMod.id)}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="truncate">{superMod.name}</span>
                      {count > 0 && (
                        <Badge 
                          variant="outline" 
                          className={`text-xs flex-shrink-0 ${isActive ? 'border-primary/30 text-primary' : ''}`}
                        >
                          {count}
                        </Badge>
                      )}
                    </div>
                  </Button>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* COLUNA 2: Submódulos - 240px */}
        <div className="w-[240px] border-r border-slate-200/60 flex-shrink-0 bg-white/50">
          <ScrollArea className="h-full">
            <div className="p-2 space-y-0.5">
              {selectedSuperModule === 'core' ? (
                // Core Database - tabs internas
                <div className="px-3 py-2 space-y-0.5">
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-auto py-2 px-3 text-sm rounded-lg bg-primary/10 text-primary font-medium"
                  >
                    <div className="flex items-center gap-2.5 w-full">
                      <Database className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 truncate text-left">Core Database</span>
                    </div>
                  </Button>
                </div>
              ) : currentSubmodules.length > 0 ? (
                // Submódulos
                currentSubmodules.map((sub) => {
                  const isActive = selectedSubmodule === sub.id;
                  
                  return (
                    <Button
                      key={sub.id}
                      variant="ghost"
                      className={`
                        w-full justify-start gap-2.5 h-auto py-2 px-3 text-sm rounded-lg transition-all
                        ${isActive
                          ? 'bg-primary/10 text-primary font-medium hover:bg-primary/20'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                        }
                      `}
                      onClick={() => setSelectedSubmodule(sub.id)}
                    >
                      <Package className="h-4 w-4 flex-shrink-0" />
                      <div className="flex-1 text-left">
                        <div className="truncate">{sub.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {sub.database.migrations.length} migrations
                        </div>
                      </div>
                    </Button>
                  );
                })
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground">
                  Nenhum submódulo
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* COLUNA 3: Conteúdo - flex-1 */}
        <div className="flex-1 overflow-auto bg-white/30">
          <div className="p-6">
            {selectedSuperModule === 'core' ? (
              // Painel do Core Database
              <div className="space-y-6">
                <Alert className="border-blue-200 bg-blue-50">
                  <Database className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    <strong>Core Database Installer</strong> - Sistema de verificação e instalação do banco de dados do Core.
                    Use a aba "Manual" para copiar e executar SQL, depois use "Verificar" para validar.
                  </AlertDescription>
                </Alert>

                {/* Tabs: Verificação vs Manual */}
                <Tabs defaultValue="verify" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm h-9 rounded-xl">
                    <TabsTrigger 
                      value="verify" 
                      className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Verificar Status
                    </TabsTrigger>
                    <TabsTrigger 
                      value="manual" 
                      className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
                    >
                      <Package className="h-3.5 w-3.5" />
                      Instalação Manual
                    </TabsTrigger>
                  </TabsList>

                  {/* Tab: Verificação */}
                  <TabsContent value="verify" className="space-y-6 mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Coluna Esquerda: Verificação e Wizard */}
                      <div className="space-y-6">
                        <VerificationPanel
                          verification={verification}
                          isVerifying={isRunning}
                          onVerify={verify}
                          onFixIssues={fixAllIssues}
                        />
                        
                        <InstallationWizard
                          logs={logs}
                          isRunning={isRunning}
                          isInstalled={verification?.isInstalled || false}
                          onInstall={install}
                          onRollback={rollback}
                          onClearLogs={clearLogs}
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

                {/* Informações Adicionais */}
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Documentação Completa:</strong> Consulte{' '}
                    <code className="bg-muted px-1.5 py-0.5 rounded text-xs">src/core/database/docs/INSTALLATION.md</code>{' '}
                    para instruções detalhadas de instalação manual e troubleshooting.
                  </AlertDescription>
                </Alert>
              </div>
            ) : selectedSubmodule ? (
              // Painel do Submódulo Selecionado
              (() => {
                const submodule = currentSubmodules.find(s => s.id === selectedSubmodule);
                if (!submodule) return <div>Submódulo não encontrado</div>;

                return (
                  <ModuleInstallationPanel
                    moduleId={submodule.id}
                    moduleName={submodule.name}
                    databaseConfig={submodule.database}
                    parentModuleName={submodule.parentName}
                  />
                );
              })()
            ) : (
              // Mensagem quando não há submódulo selecionado
              <Card className="p-12 text-center border-dashed">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">Selecione um submódulo</h3>
                <p className="text-sm text-muted-foreground">
                  Escolha um submódulo na coluna à esquerda para ver os detalhes de instalação
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
