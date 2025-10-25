// @ts-nocheck
/**
 * Página de Visão Geral dos Módulos
 * 
 * Exibe todos os módulos instalados no sistema com suas informações,
 * status, funcionalidades e estatísticas.
 * Permite ativar/desativar módulos diretamente.
 */

import React, { useState } from 'react';
import { useModulesList, type ModuleInfo } from '@/core/users/hooks/useModuleAccessManagement';
import { ModuleCard } from '../components/ModuleCard';
import { Package, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Card, CardContent } from '@/core/ui/library/card';
import { ModuleAccessConfigModal } from '@/core/users/components/ModuleAccessConfigModal';

export default function ModulesOverview() {
  const { data: modules = [], isLoading } = useModulesList();
  const [selectedModule, setSelectedModule] = useState<ModuleInfo | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const handleConfigureModule = (module: ModuleInfo) => {
    setSelectedModule(module);
    setIsConfigModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsConfigModalOpen(false);
    setSelectedModule(null);
  };

  const activeModules = modules.filter(m => m.rule?.is_active !== false).length;
  const inactiveModules = modules.length - activeModules;
  const totalSettings = modules.reduce((acc, m) => acc + (m.settingsCount || 0), 0);
  const totalMenus = modules.reduce((acc, m) => acc + (m.menuItemsCount || 0), 0);

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center gap-3">
          <Package className="h-6 w-6 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Gerenciamento de Módulos
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Ative, desative e configure módulos do sistema
            </p>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">Carregando módulos...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hero Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-primary">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total de Módulos</p>
                      <h3 className="text-3xl font-bold mt-2">{modules.length}</h3>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Package className="h-6 w-6 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-green-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Módulos Ativos</p>
                      <h3 className="text-3xl font-bold text-green-600 mt-2">{activeModules}</h3>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center">
                      <Package className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Módulos Inativos</p>
                      <h3 className="text-3xl font-bold text-orange-600 mt-2">{inactiveModules}</h3>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-orange-500/10 flex items-center justify-center">
                      <Package className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Configurações</p>
                      <h3 className="text-3xl font-bold text-blue-600 mt-2">{totalSettings}</h3>
                    </div>
                    <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <Package className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Info Banner */}
            <Alert className="border-l-4 border-l-primary bg-primary/5">
              <Info className="h-4 w-4 text-primary" />
              <AlertDescription className="text-sm">
                <span className="font-medium">Arquitetura Modular:</span> Cada módulo é independente e pode ser 
                ativado/desativado sem afetar outros. Use o toggle para controle rápido ou a configuração avançada 
                para regras detalhadas de acesso.
              </AlertDescription>
            </Alert>

            {/* Grid de módulos */}
            {modules.length > 0 ? (
              <div>
                <div className="mb-4">
                  <h3 className="text-lg font-semibold">Módulos Instalados ({modules.length})</h3>
                  <p className="text-sm text-muted-foreground">Gerencie o status e permissões de cada módulo</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {modules.map((module) => (
                    <ModuleCard 
                      key={module.id} 
                      module={module} 
                      onConfigure={handleConfigureModule}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <Card className="p-12 text-center border-dashed border-2">
                <div className="h-20 w-20 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                  <Package className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Nenhum módulo encontrado</h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Adicione módulos em <code className="bg-muted px-2 py-1 rounded font-mono">src/modules/</code> 
                  para começar a usar o sistema
                </p>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Modal de Configuração */}
      <ModuleAccessConfigModal
        module={selectedModule}
        isOpen={isConfigModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}



