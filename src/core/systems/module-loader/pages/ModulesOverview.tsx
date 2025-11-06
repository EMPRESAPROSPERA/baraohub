// @ts-nocheck
/**
 * Página de Visão Geral dos Módulos
 * 
 * Exibe todos os módulos instalados no sistema com suas informações,
 * status, funcionalidades e estatísticas.
 */

import React, { useState } from 'react';
import { useModulesList } from '../hooks/useModulesList';
import { Package, ChevronDown, ChevronUp, Settings } from 'lucide-react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Skeleton } from "@/core/ui/library/skeleton";
import { Switch } from "@/core/ui/library/switch";
import { Label } from "@/core/ui/library/label";
import { Separator } from "@/core/ui/library/separator";
import { toast } from 'sonner';
import { ModuleAccessConfigModal } from '@/core/modules/users/components/ModuleAccessConfigModal';
import { useModulesList as useModulesListWithRules } from '@/core/modules/users/hooks/useModuleAccessManagement';

export default function ModulesOverview() {
  const { modules = [], isLoading } = useModulesList();
  const { data: modulesWithRules = [] } = useModulesListWithRules();
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [activeStatuses, setActiveStatuses] = useState<Record<string, boolean>>({});
  const [selectedModule, setSelectedModule] = useState<any | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const activeModules = modules.filter(m => m.status === 'active').length;
  const totalSettings = modules.reduce((acc, m) => acc + (m.settingsCount || 0), 0);
  const totalMenus = modules.reduce((acc, m) => acc + (m.menuItemsCount || 0), 0);

  const toggleExpanded = (moduleId: string) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const toggleModuleActive = (moduleId: string, currentStatus: boolean) => {
    setActiveStatuses(prev => ({
      ...prev,
      [moduleId]: !currentStatus
    }));
    toast.success(
      !currentStatus ? `Módulo ${moduleId} ativado!` : `Módulo ${moduleId} desativado!`
    );
    // TODO: Integrar com API para persistir mudança
    console.log(`Módulo ${moduleId} ${!currentStatus ? 'ativado' : 'desativado'}`);
  };

  const isModuleActive = (module: any) => {
    return activeStatuses[module.id] ?? (module.status === 'active');
  };

  const handleConfigureModule = (module: any) => {
    // Buscar o módulo com regras correspondente
    let moduleWithRules = modulesWithRules.find(m => m.id === module.id);
    
    // Se não encontrar, criar um objeto compatível com regras padrão
    if (!moduleWithRules) {
      moduleWithRules = {
        id: module.id,
        name: module.name,
        description: module.description || 'Sem descrição',
        version: module.version || '1.0.0',
        status: module.status || 'active',
        features: module.features || [],
        settingsCount: module.settingsCount || 0,
        menuItemsCount: module.menuItemsCount || 0,
        hasRule: false,
        rule: null,
        dependencies: [],
        author: module.author || 'Sistema'
      };
    }
    
    setSelectedModule(moduleWithRules);
    setIsConfigModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsConfigModalOpen(false);
    setSelectedModule(null);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-border/60 dark:border-border/40">
      {/* Header - Fixo */}
      <div className="border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25 px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
            <Package className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
              Gerenciamento de Módulos
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Gerencie status, permissões e configurações dos módulos do sistema
            </p>
          </div>
        </div>
      </div>

      {/* Content - Com scroll interno */}
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-6">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 hover:shadow-lg transition-all">
                <CardContent className="pt-6">
                  <div className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">{modules.length}</div>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-1">Total de Módulos</p>
                </CardContent>
              </Card>
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 hover:shadow-lg transition-all">
                <CardContent className="pt-6">
                  <div className="text-3xl font-bold text-primary dark:text-primary">{activeModules}</div>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-1">Módulos Ativos</p>
                </CardContent>
              </Card>
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 hover:shadow-lg transition-all">
                <CardContent className="pt-6">
                  <div className="text-3xl font-bold text-primary-gradient dark:text-primary-gradient">{totalSettings}</div>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-1">Configurações</p>
                </CardContent>
              </Card>
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50 hover:shadow-lg transition-all">
                <CardContent className="pt-6">
                  <div className="text-3xl font-bold text-foreground dark:text-foreground">{totalMenus}</div>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 mt-1">Itens de Menu</p>
                </CardContent>
              </Card>
            </div>

            {/* Grid de módulos */}
            {modules.length > 0 ? (
              <div>
                <div className="mb-4">
                  <h3 className="text-lg font-semibold">Módulos Instalados ({modules.length})</h3>
                  <p className="text-sm text-muted-foreground">Visualize informações sobre cada módulo</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {modules.map((module) => {
                    const isActive = isModuleActive(module);
                    const isExpanded = expandedModules.has(module.id);
                    
                    return (
                      <Card key={module.id} className="group hover:shadow-xl transition-all duration-300 relative overflow-hidden border-border/60 dark:border-border/40 bg-card dark:bg-card">
                        {/* Barra de status superior */}
                        <div className={`absolute top-0 left-0 right-0 h-1 ${
                          isActive 
                            ? 'bg-gradient-to-r from-primary via-primary-gradient to-primary' 
                            : 'bg-gradient-to-r from-muted-foreground/40 via-muted-foreground/30 to-muted-foreground/40'
                        }`} />
                        
                        <CardContent className="pt-6 pb-4">
                          {/* Header - Sempre visível */}
                          <div 
                            className="flex items-start gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => toggleExpanded(module.id)}
                          >
                            {/* Ícone do módulo */}
                            <div className={`h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md transition-all duration-200 ${
                              isActive
                                ? 'bg-gradient-to-br from-primary/20 via-primary/15 to-primary-gradient/20 dark:from-primary/30 dark:via-primary/25 dark:to-primary-gradient/30 border-2 border-primary/30 dark:border-primary/40' 
                                : 'bg-muted/50 dark:bg-muted/30 border-2 border-border/30 dark:border-border/20'
                            }`}>
                              <Package className={`h-6 w-6 ${
                                isActive 
                                  ? 'text-primary dark:text-primary' 
                                  : 'text-muted-foreground dark:text-muted-foreground/70'
                              }`} />
                            </div>
                            
                            {/* Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2 mb-1.5">
                                <h3 className="font-bold text-base truncate text-foreground dark:text-foreground">
                                  {module.name}
                                </h3>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Badge 
                                    variant={isActive ? 'default' : 'secondary'} 
                                    className={`text-[10px] font-semibold ${
                                      isActive 
                                        ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary border-primary/30' 
                                        : 'bg-muted text-muted-foreground dark:bg-muted/50 dark:text-muted-foreground/80'
                                    }`}
                                  >
                                    {isActive ? 'Ativo' : 'Inativo'}
                                  </Badge>
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground dark:text-muted-foreground/70" />
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground dark:text-muted-foreground/80 line-clamp-2">
                                {module.description}
                              </p>
                            </div>
                          </div>

                          {/* Conteúdo Expandido */}
                          {isExpanded && (
                            <div className="space-y-4 mt-4">
                              <Separator />
                              
                              {/* Section 1: Status e Controle */}
                              <div className="space-y-3">
                                {/* Toggle Ativar/Desativar */}
                                <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all shadow-sm ${
                                  isActive 
                                    ? 'bg-gradient-to-br from-primary/5 to-primary-gradient/5 dark:from-primary/10 dark:to-primary-gradient/10 border-primary/30 dark:border-primary/40' 
                                    : 'bg-muted/30 dark:bg-muted/20 border-border/50 dark:border-border/30'
                                }`}>
                                  <div className="flex-1">
                                    <Label 
                                      htmlFor={`toggle-${module.id}`} 
                                      className="cursor-pointer block"
                                    >
                                      <div className="flex items-center gap-2 mb-1">
                                        <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
                                        <span className="font-bold text-sm text-foreground dark:text-foreground">
                                          {isActive ? 'Módulo Ativo' : 'Módulo Inativo'}
                                        </span>
                                      </div>
                                      <span className="text-xs text-muted-foreground dark:text-muted-foreground/80 ml-4">
                                        {isActive ? 'Visível e operacional no sistema' : 'Oculto para todos os usuários'}
                                      </span>
                                    </Label>
                                  </div>
                                  <Switch
                                    id={`toggle-${module.id}`}
                                    checked={isActive}
                                    onCheckedChange={() => toggleModuleActive(module.id, isActive)}
                                    className="data-[state=checked]:bg-primary data-[state=checked]:dark:bg-primary"
                                  />
                                </div>
                              </div>

                              {/* Section 2: Informações Técnicas */}
                              <div className="space-y-3">
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Informações Técnicas</h4>
                                
                                {/* Grid de Info Técnicas */}
                                <div className="grid grid-cols-2 gap-3">
                                  {/* Versão e ID */}
                                  <div className="col-span-2 p-3 bg-gradient-to-br from-muted/50 to-muted/30 dark:from-muted/30 dark:to-muted/15 rounded-lg border border-border/50 dark:border-border/30">
                                    <div className="grid grid-cols-2 gap-3">
                                      <div>
                                        <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wider mb-1">Versão</p>
                                        <p className="font-mono text-sm font-bold text-foreground dark:text-foreground">{module.version || '1.0.0'}</p>
                                      </div>
                                      <div>
                                        <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wider mb-1">ID</p>
                                        <code className="text-xs font-mono font-semibold text-primary dark:text-primary">{module.id}</code>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Configurações */}
                                  <div className="p-3 bg-gradient-to-br from-primary/10 to-primary-gradient/10 dark:from-primary/20 dark:to-primary-gradient/20 rounded-lg border-2 border-primary/30 dark:border-primary/40 shadow-sm">
                                    <p className="text-[10px] text-primary dark:text-primary uppercase tracking-wider mb-1 font-semibold">Configurações</p>
                                    <p className="text-2xl font-extrabold text-primary dark:text-primary">
                                      {module.settingsCount || 0}
                                    </p>
                                  </div>

                                  {/* Menus */}
                                  <div className="p-3 bg-gradient-to-br from-primary-gradient/10 to-primary/10 dark:from-primary-gradient/20 dark:to-primary/20 rounded-lg border-2 border-primary-gradient/30 dark:border-primary-gradient/40 shadow-sm">
                                    <p className="text-[10px] text-primary-gradient dark:text-primary-gradient uppercase tracking-wider mb-1 font-semibold">Itens de Menu</p>
                                    <p className="text-2xl font-extrabold text-primary-gradient dark:text-primary-gradient">
                                      {module.menuItemsCount || 0}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Section 3: Funcionalidades */}
                              {module.features && module.features.length > 0 && (
                                <div className="space-y-2">
                                  <h4 className="text-xs font-semibold text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wide">Funcionalidades</h4>
                                  <div className="p-3 bg-muted/40 dark:bg-muted/25 rounded-lg border border-border/50 dark:border-border/30">
                                    <div className="flex flex-wrap gap-1.5">
                                      {module.features.slice(0, 8).map((feature, idx) => (
                                        <Badge 
                                          key={idx} 
                                          variant="secondary" 
                                          className="text-[10px] font-medium bg-background dark:bg-background/80 border-border/30 dark:border-border/20"
                                        >
                                          {feature}
                                        </Badge>
                                      ))}
                                      {module.features.length > 8 && (
                                        <Badge variant="outline" className="text-[10px] font-medium border-primary/30 text-primary dark:border-primary/40 dark:text-primary">
                                          +{module.features.length - 8} mais
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* Section 4: Informação do Desenvolvedor */}
                              {module.author && (
                                <div className="px-3 py-2 bg-muted/30 dark:bg-muted/20 rounded-lg border border-border/50 dark:border-border/30">
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-primary/15 dark:bg-primary/25 flex items-center justify-center flex-shrink-0">
                                      <span className="text-xs">?????</span>
                                    </div>
                                    <div>
                                      <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/80">Desenvolvido por</p>
                                      <p className="text-xs font-semibold text-foreground dark:text-foreground">{module.author}</p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              <Separator />

                              {/* Section 5: Ações */}
                              <Button
                                variant="default"
                                size="sm"
                                className="w-full bg-gradient-to-r from-primary to-primary-gradient hover:from-primary/90 hover:to-primary-gradient/90 shadow-md hover:shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleConfigureModule(module);
                                }}
                              >
                                <Settings className="h-4 w-4 mr-2" />
                                Configuração Avançada
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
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
          </>
        )}
        </div>
      </div>

      {/* Modal de Configuração Avançada */}
      <ModuleAccessConfigModal
        module={selectedModule}
        isOpen={isConfigModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
}



