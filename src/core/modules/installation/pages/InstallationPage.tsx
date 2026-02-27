import React, { useEffect, useMemo, useState } from 'react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Building2, CheckCircle, Database, Info, Package, Shield } from 'lucide-react';
import { useInstallation } from '@/core/systems/database/installer/useInstallation';
import { InstallationPanel } from '@/core/systems/database/installer/InstallationPanel';
import { InstallationWizard } from '@/core/systems/database/installer/InstallationWizard';
import { ProgressTracker } from '@/core/systems/database/installer/ProgressTracker';
import { MIGRATIONS } from '@/core/systems/database/installer/migrations';
import { ModuleInstallationPanel } from '@/core/systems/database/installer/ModuleInstallationPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useModules } from '@/core/systems/module-loader/hooks/useModules';
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Card } from "@/core/ui/library/card";
import { CORE_SUBMODULES, getCoreSubmodule } from '@/core/systems/database/config/coreModules.config';
import type { DatabaseConfig } from '@/core/systems/module-loader/types';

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
      database?: unknown;
      parentName: string;
      coreSubmodule?: typeof CORE_SUBMODULES[0];
    }>>();

    // Core Database com seus submódulos
    superMods.push({
      id: 'core',
      name: 'Core Database',
      hasSubmodules: true
    });
    
    // Mapear submódulos do Core
    subsMap.set('core', CORE_SUBMODULES.map(sub => ({
      id: `core-${sub.id}`,
      name: sub.name,
      parentName: 'Core Database',
      coreSubmodule: sub
    })));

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
                {isCoreInstalled ? "✓ Instalado" : "✗ Não Instalado"}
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
              {currentSubmodules.length > 0 ? (
                // Submódulos
                currentSubmodules.map((sub) => {
                  const isActive = selectedSubmodule === sub.id;
                  const migrationsCount = sub.coreSubmodule 
                    ? sub.coreSubmodule.migrations.length 
                    : sub.database?.migrations?.length || 0;
                  
                  // Ícone dinâmico
                  const IconComponent = sub.coreSubmodule?.icon === 'Shield' ? Shield :
                                       sub.coreSubmodule?.icon === 'Building2' ? Building2 :
                                       sub.coreSubmodule?.icon === 'Database' ? Database : Package;
                  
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
                      <IconComponent className="h-4 w-4 flex-shrink-0" />
                      <div className="flex-1 text-left">
                        <div className="truncate">{sub.name}</div>
                        <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                          {migrationsCount} migration{migrationsCount !== 1 ? 's' : ''}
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
            {selectedSubmodule ? (
              // Painel do Submódulo Selecionado
              (() => {
                const submodule = currentSubmodules.find(s => s.id === selectedSubmodule);
                if (!submodule) return <div className="text-foreground dark:text-foreground">Submódulo não encontrado</div>;

                // Se for submódulo do Core, usar configuração específica
                if (submodule.coreSubmodule) {
                  const coreConfig = submodule.coreSubmodule;
                  
                  // Criar databaseConfig compatível com tipos corretos
                  const databaseConfig: DatabaseConfig = {
                    hasMigrations: true,
                    migrations: coreConfig.migrations.map(m => ({
                      id: m.id,
                      name: m.name,
                      description: m.description,
                      sqlContent: m.sql,
                      category: (m.category === 'schema' || m.category === 'security' || m.category === 'storage' || m.category === 'seeds' ? m.category : 'schema') as 'schema' | 'security' | 'storage' | 'seeds'
                    })),
                    tables: coreConfig.tables,
                    description: coreConfig.description,
                    verification: coreConfig.verification,
                    requiresCore: false
                  };

                  return (
                    <ModuleInstallationPanel
                      key={coreConfig.id} // ✓ FORÇA NOVA INSTÂNCIA ao trocar módulo
                      moduleId={coreConfig.id}
                      moduleName={coreConfig.name}
                      databaseConfig={databaseConfig}
                      parentModuleName="Core Database"
                      requiresCore={false}
                      dependencies={coreConfig.dependencies}
                    />
                  );
                }

                // Submódulo de outro módulo
                return (
                  <ModuleInstallationPanel
                    key={submodule.id} // ✓ FORÇA NOVA INSTÂNCIA ao trocar módulo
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
                    key={superModule.id} // ✓ FORÇA NOVA INSTÂNCIA ao trocar módulo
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
