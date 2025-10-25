import React, { useEffect, useMemo, useState } from 'react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Database, Info, Package, CheckCircle } from 'lucide-react';
import { useInstallation } from '@/core/database/installer/useInstallation';
import { InstallationPanel } from '@/core/database/installer/InstallationPanel';
import { InstallationWizard } from '@/core/database/installer/InstallationWizard';
import { ProgressTracker } from '@/core/database/installer/ProgressTracker';
import { MIGRATIONS } from '@/core/database/installer/migrations';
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
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
              <Database className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
                Instalação de Módulos
              </h1>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                Gerencie a instalação do Core Database e módulos do sistema
              </p>
            </div>
          </div>
          {/* Status Badge */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">Core Database</div>
              <Badge variant={isCoreInstalled ? "default" : "outline"} className={isCoreInstalled ? "bg-gradient-to-r from-green-600 to-green-500 dark:from-green-700 dark:to-green-600 hover:from-green-700 hover:to-green-600 dark:hover:from-green-600 dark:hover:to-green-500 text-white border-0" : "bg-gradient-to-r from-orange-600 to-orange-500 dark:from-orange-700 dark:to-orange-600 hover:from-orange-700 hover:to-orange-600 dark:hover:from-orange-600 dark:hover:to-orange-500 text-white border-0"}>
                {isCoreInstalled ? "✓ Instalado" : "⚠ Não Instalado"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Layout de 3 Colunas */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA 1: Super Módulos - 200px */}
        <div className="w-[200px] border-r border-border/60 dark:border-border/40 flex-shrink-0 bg-card/50 dark:bg-card/30">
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
                        ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30'
                        : 'text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground'
                      }
                    `}
                    onClick={() => setSelectedSuperModule(superMod.id)}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="truncate">{superMod.name}</span>
                      {count > 0 && (
                        <Badge 
                          variant="outline" 
                          className={`text-xs flex-shrink-0 ${isActive ? 'border-primary/30 dark:border-primary/40 text-primary dark:text-primary' : 'border-border/50 dark:border-border/40 text-muted-foreground dark:text-muted-foreground/70'}`}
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
        <div className="w-[240px] border-r border-border/60 dark:border-border/40 flex-shrink-0 bg-card/50 dark:bg-card/30">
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
                          ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30'
                          : 'text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground'
                        }
                      `}
                      onClick={() => setSelectedSubmodule(sub.id)}
                    >
                      <Package className="h-4 w-4 flex-shrink-0" />
                      <div className="flex-1 text-left">
                        <div className="truncate">{sub.name}</div>
                        <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                          {sub.database.migrations.length} migrations
                        </div>
                      </div>
                    </Button>
                  );
                })
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground dark:text-muted-foreground/70">
                  Nenhum submódulo
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* COLUNA 3: Conteúdo - flex-1 */}
        <div className="flex-1 overflow-auto bg-background/50 dark:bg-background/30">
          <div className="p-6 overflow-x-hidden max-w-full">
            {selectedSuperModule === 'core' ? (
              // Painel do Core Database usando template unificado
              <InstallationPanel
                moduleName="Core Database"
                moduleDescription="Tabelas fundamentais de usuários, permissões e configurações do sistema."
                moduleIcon={<Database className="h-5 w-5 text-white" />}
                migrationsCount={MIGRATIONS.length}
                tablesCount={6}
                verification={verification}
                isVerifying={isRunning}
                onVerify={verify}
                onFixIssues={fixAllIssues}
                migrations={MIGRATIONS.map(m => ({
                  id: m.id,
                  name: m.name,
                  description: m.description,
                  sql: m.sql,
                  category: m.category,
                  status: migrations.find(mig => mig.id === m.id)?.status || 'pending'
                }))}
                logs={logs}
                onClearLogs={clearLogs}
                isRunning={isRunning}
                installerTitle="Core Database Installer"
                installerDescription="Sistema de verificação e instalação do banco de dados do Core. Use a aba 'Manual' para copiar e executar SQL, depois use 'Verificar' para validar."
                documentationPath="src/core/database/docs/INSTALLATION.md"
                installationActions={
                  <InstallationWizard
                    isRunning={isRunning}
                    isInstalled={verification?.isInstalled || false}
                    hasVerified={verification !== null}
                    onInstall={install}
                    onRollback={rollback}
                  />
                }
                progressTracker={
                  (currentStep > 0 || isRunning || migrations.some(m => m.status !== 'pending')) ? (
                    <ProgressTracker
                      migrations={migrations}
                      currentStep={currentStep}
                    />
                  ) : undefined
                }
              />
            ) : selectedSubmodule ? (
              // Painel do Submódulo Selecionado
              (() => {
                const submodule = currentSubmodules.find(s => s.id === selectedSubmodule);
                if (!submodule) return <div className="text-foreground dark:text-foreground">Submódulo não encontrado</div>;

                return (
                  <ModuleInstallationPanel
                    moduleId={submodule.id}
                    moduleName={submodule.name}
                    databaseConfig={submodule.database}
                    parentModuleName={submodule.parentName}
                  />
                );
              })()
            ) : (() => {
              // Super módulo simples (sem submódulos) como Vendas
              const superModule = superModules.find(s => s.id === selectedSuperModule);
              
              if (superModule?.database && !superModule.hasSubmodules) {
                return (
                  <ModuleInstallationPanel
                    moduleId={superModule.id}
                    moduleName={superModule.name}
                    databaseConfig={superModule.database}
                  />
                );
              }
              
              // Mensagem quando não há submódulo selecionado
              return (
                <Card className="p-12 text-center border-dashed border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
                  <Package className="h-12 w-12 mx-auto text-muted-foreground dark:text-muted-foreground/60 mb-4 opacity-50" />
                  <h3 className="text-lg font-semibold mb-2 text-foreground dark:text-foreground">Selecione um submódulo</h3>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                    Escolha um submódulo na coluna à esquerda para ver os detalhes de instalação
                  </p>
                </Card>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
