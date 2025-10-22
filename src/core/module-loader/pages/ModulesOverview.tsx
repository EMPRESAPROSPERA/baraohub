/**
 * Página de Visão Geral dos Módulos
 * 
 * Exibe todos os módulos instalados no sistema com suas informações,
 * status, funcionalidades e estatísticas
 */

import React from 'react';
import { StandardPage } from '@/core/page-system';
import { useModulesList } from '@/core/module-loader/hooks/useModulesList';
import { ModuleCard } from '@/components/modules';
import { Package, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';

export default function ModulesOverview() {
  const { modules, isLoading } = useModulesList();

  return (
    <StandardPage
      variant="default"
      header={{
        title: "Módulos do Sistema",
        description: "Visão geral de todos os módulos instalados e suas funcionalidades",
        icon: Package
      }}
      loading={isLoading}
    >
      <div className="space-y-6">
        {/* Informação */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            O sistema utiliza uma arquitetura modular onde cada módulo contribui com funcionalidades,
            menus e configurações de forma independente.
          </AlertDescription>
        </Alert>

        {/* Estatísticas gerais */}
        <Card className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold text-primary">
                {modules.length}
              </div>
              <div className="text-sm text-muted-foreground">
                Módulos Instalados
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-green-600">
                {modules.filter(m => m.conv_status === 'active').length}
              </div>
              <div className="text-sm text-muted-foreground">
                Ativos
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-blue-600">
                {modules.reduce((acc, m) => acc + m.settingsCount, 0)}
              </div>
              <div className="text-sm text-muted-foreground">
                Configurações
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold text-purple-600">
                {modules.reduce((acc, m) => acc + m.menuItemsCount, 0)}
              </div>
              <div className="text-sm text-muted-foreground">
                Menus
              </div>
            </div>
          </div>
        </Card>

        {/* Grid de módulos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((module) => (
            <ModuleCard key={module.id} module={module} />
          ))}
        </div>

        {/* Sem módulos */}
        {modules.length === 0 && (
          <Card className="p-12 text-center">
            <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Nenhum módulo encontrado</h3>
            <p className="text-sm text-muted-foreground">
              Adicione módulos em <code className="bg-muted px-2 py-1 rounded">src/modules/</code>
            </p>
          </Card>
        )}
      </div>
    </StandardPage>
  );
}



