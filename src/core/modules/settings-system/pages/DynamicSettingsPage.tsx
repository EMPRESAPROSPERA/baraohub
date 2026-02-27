/**
 * Página de Configurações Dinâmica - Layout 3 Colunas Minimalista
 * 
 * Design limpo e profissional com foco no conteúdo
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useModuleSettings } from '@/core/systems/module-loader';
import { Tabs, TabsContent } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { 
  Loader2, 
  Plus,
  Settings as SettingsIcon
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

export function DynamicSettingsPage() {
  const { settingsPages, isLoading } = useModuleSettings();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Ler parâmetros da URL
  const urlModule = searchParams.get('module');
  const urlTab = searchParams.get('tab');
  
  // Estado para controlar módulo selecionado
  const [selectedModule, setSelectedModule] = useState<string | null>(urlModule);
  const [selectedTab, setSelectedTab] = useState<string | null>(urlTab);
  
  // Estado para seletor de instâncias (específico para whatsapp-setup)
  const [setupInstances, setSetupInstances] = useState<Array<{ id: string; name: string; progress: number }>>([]);
  const [selectedSetupInstance, setSelectedSetupInstance] = useState<string | null>(null);

  // Agrupar settings por módulo (category)
  const settingsByModule = useMemo(() => {
    const grouped = settingsPages.reduce((acc, page) => {
      const category = page.category || 'Outros';
      if (!acc[category]) acc[category] = [];
      acc[category].push(page);
      return acc;
    }, {} as Record<string, typeof settingsPages>);

    // Ordenar cada grupo internamente
    Object.keys(grouped).forEach(key => {
      grouped[key].sort((a, b) => (a.order || 0) - (b.order || 0));
    });

    return grouped;
  }, [settingsPages]);

  // Ordenar módulos: primeiro 'core' (Sistema), depois alfabético
  const sortedModules = useMemo(() => {
    return Object.keys(settingsByModule).sort((a, b) => {
      if (a === 'Sistema') return -1;
      if (b === 'Sistema') return 1;
      return a.localeCompare(b);
    });
  }, [settingsByModule]);

  // Função para atualizar URL
  const updateURL = useCallback((module: string | null, tab: string | null) => {
    const newParams = new URLSearchParams();
    if (module) newParams.set('module', module);
    if (tab) newParams.set('tab', tab);
    const newURL = newParams.toString();
    console.log('[DynamicSettingsPage] Atualizando URL:', { module, tab, newURL, currentURL: window.location.href });
    // Usar replace: false para garantir que a URL seja atualizada e apareça no histórico
    setSearchParams(newParams, { replace: false });
  }, [setSearchParams]);

  // Sincronizar estado com URL (quando URL muda - apenas na inicialização ou mudança externa)
  useEffect(() => {
    // Só atualizar estado se a URL mudou e o estado não corresponde
    if (urlModule && urlModule !== selectedModule) {
      console.log('[DynamicSettingsPage] URL mudou - atualizando módulo:', urlModule);
      setSelectedModule(urlModule);
    }
    if (urlTab && urlTab !== selectedTab) {
      console.log('[DynamicSettingsPage] URL mudou - atualizando tab:', urlTab);
      setSelectedTab(urlTab);
    }
  }, [urlModule, urlTab, selectedModule, selectedTab]); // Incluído para comparação, mas não causa loop porque só atualiza se diferente

  // Definir m�dulo e aba inicial
  // Definir módulo e aba inicial (se não houver na URL)
  React.useEffect(() => {
    if (!selectedModule && sortedModules.length > 0 && !urlModule) {
      const firstModule = sortedModules[0];
      setSelectedModule(firstModule);
      const firstSettings = settingsByModule[firstModule];
      if (firstSettings?.length > 0) {
        // Se primeiro item tem children, selecionar o primeiro child
        const firstPage = firstSettings[0];
        const firstTab = firstPage.children && firstPage.children.length > 0
          ? firstPage.children[0].id
          : firstPage.id;
        setSelectedTab(firstTab);
        updateURL(firstModule, firstTab);
      }
    }
  }, [sortedModules, settingsByModule, selectedModule, urlModule, updateURL]);
  
  // Escutar evento de atualização de instâncias do EvolutionN8nSetup
  React.useEffect(() => {
    const handleInstancesUpdate = (event: CustomEvent) => {
      const { instances, selectedId } = event.detail || {};
      if (instances) {
        setSetupInstances(instances);
        setSelectedSetupInstance(selectedId);
      }
    };
    
    window.addEventListener('evolution-setup-instances-updated', handleInstancesUpdate as EventListener);
    return () => window.removeEventListener('evolution-setup-instances-updated', handleInstancesUpdate as EventListener);
  }, []);

  // Calcular currentSettings e currentPage ANTES de qualquer early return
  const currentSettings = useMemo(() => {
    return selectedModule ? settingsByModule[selectedModule] || [] : [];
  }, [selectedModule, settingsByModule]);
  
  // Buscar página atual (pode estar em children)
  const currentPage = useMemo(() => {
    for (const page of currentSettings) {
      if (page.id === selectedTab) return page;
      if (page.children) {
        const child = page.children.find(c => c.id === selectedTab);
        if (child) return child;
      }
    }
    return undefined;
  }, [currentSettings, selectedTab]);

  // Loading state - DEPOIS de todos os hooks
  if (isLoading) {
    return (
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-border/60 dark:border-border/40 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary dark:text-primary" />
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25 px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
            <SettingsIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
              Configurações
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Gerencie as configurações e integrações do sistema
            </p>
          </div>
        </div>
      </div>

      {/* Layout de 3 Colunas */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA 1: Módulos - 200px */}
        <div className="w-[200px] border-r border-border/60 dark:border-border/40 flex-shrink-0 bg-card/50 dark:bg-card/30">
          <ScrollArea className="h-full">
            <div className="p-3 space-y-1">
              {/* Botão para cada módulo */}
              {sortedModules.map((moduleName) => {
                const moduleSettings = settingsByModule[moduleName];
                const isActive = selectedModule === moduleName;
                
                // Contar settings (incluindo children)
                const settingsCount = moduleSettings.reduce((count, page) => {
                  return count + (page.children ? page.children.length : 1);
                }, 0);
                
                return (
                  <Button
                    key={moduleName}
                    variant="ghost"
                    className={`
                      w-full justify-start h-auto py-2 px-3 text-sm rounded-lg transition-all
                      ${isActive
                        ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30'
                        : 'text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground'
                      }
                    `}
                    onClick={() => {
                      const firstPage = moduleSettings.length > 0 ? moduleSettings[0] : null;
                      const firstTab = firstPage && firstPage.children && firstPage.children.length > 0
                        ? firstPage.children[0].id
                        : firstPage?.id || null;
                      
                      // Atualizar estado e URL simultaneamente
                      setSelectedModule(moduleName);
                      if (firstTab) {
                        setSelectedTab(firstTab);
                        updateURL(moduleName, firstTab);
                      } else {
                        updateURL(moduleName, null);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="truncate">{moduleName}</span>
                      <Badge 
                        variant="outline" 
                        className={`text-[10px] py-0.5 font-medium flex-shrink-0 ${isActive ? 'bg-primary/15 border-primary/30 dark:border-primary/40 text-primary dark:text-primary' : 'border-border/50 dark:border-border/40 text-muted-foreground dark:text-muted-foreground/70'}`}
                      >
                        {settingsCount}
                      </Badge>
                    </div>
                  </Button>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* COLUNA 2: Configurações do Módulo - 240px */}
        <div className="w-[240px] border-r border-border/60 dark:border-border/40 flex-shrink-0 bg-card/50 dark:bg-card/30">
          <ScrollArea className="h-full">
            <div className="p-2 space-y-0.5">
              {/* Configurações do módulo selecionado */}
              {currentSettings.map((page) => {
                const Icon = page.icon;
                const hasChildren = page.children && page.children.length > 0;
                
                // Se tem children, renderizar com subitems
                if (hasChildren) {
                  return (
                    <div key={page.id} className="space-y-0.5">
                      {/* Item pai (não clicável, apenas label) */}
                      <div className="px-3 py-2">
                        <div className="flex items-center gap-2.5 text-sm text-foreground font-medium">
                          {Icon && <Icon className="h-4 w-4 flex-shrink-0 text-primary" />}
                          <span className="flex-1 truncate">{page.label}</span>
                        </div>
                      </div>
                      
                      {/* Subitems (indentados) */}
                      {page.children!
                        .slice()
                        .sort((a, b) => {
                          // Sort: active item first, then by original order
                          if (selectedTab === a.id) return -1;
                          if (selectedTab === b.id) return 1;
                          return 0;
                        })
                        .map((child) => {
                        const ChildIcon = child.icon;
                        const isActive = selectedTab === child.id;
                        
                        return (
                          <Button
                            key={child.id}
                            variant="ghost"
                            className={`
                              w-full justify-start gap-2.5 h-auto py-2 px-3 pl-6 text-sm rounded-lg transition-all
                              ${isActive
                                ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30'
                                : 'text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground'
                              }
                            `}
                            onClick={() => {
                              // Atualizar estado e URL simultaneamente
                              setSelectedTab(child.id);
                              if (selectedModule) {
                                updateURL(selectedModule, child.id);
                              }
                            }}
                          >
                            {ChildIcon && (
                              <ChildIcon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-primary dark:text-primary' : 'text-muted-foreground dark:text-muted-foreground/70'}`} />
                            )}
                            <span className="text-left truncate flex-1">
                              {child.label}
                            </span>
                            {child.badge && (
                              <Badge 
                                variant="outline" 
                                className={`text-[10px] py-0.5 font-medium flex-shrink-0 ${isActive ? 'bg-primary/15 border-primary/30 dark:border-primary/40 text-primary dark:text-primary' : 'border-border/50 dark:border-border/40 text-muted-foreground dark:text-muted-foreground/70'}`}
                              >
                                {child.badge}
                              </Badge>
                            )}
                          </Button>
                        );
                      })}
                    </div>
                  );
                }
                
                // Item normal (sem children)
                const isActive = selectedTab === page.id;
                return (
                  <Button
                    key={page.id}
                    variant="ghost"
                    className={`
                      w-full justify-start gap-2.5 h-auto py-2 px-3 text-sm rounded-lg transition-all
                      ${isActive
                        ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30'
                        : 'text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground'
                      }
                    `}
                    onClick={() => {
                      // Atualizar estado e URL simultaneamente
                      setSelectedTab(page.id);
                      if (selectedModule) {
                        updateURL(selectedModule, page.id);
                      }
                    }}
                  >
                    {Icon && (
                      <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-primary dark:text-primary' : 'text-muted-foreground dark:text-muted-foreground/70'}`} />
                    )}
                    <span className="text-left truncate flex-1">
                      {page.label}
                    </span>
                    {page.badge && (
                      <Badge 
                        variant="outline" 
                        className={`text-[10px] py-0.5 font-medium flex-shrink-0 ${isActive ? 'bg-primary/15 border-primary/30 dark:border-primary/40 text-primary dark:text-primary' : 'border-border/50 dark:border-border/40 text-muted-foreground dark:text-muted-foreground/70'}`}
                      >
                        {page.badge}
                      </Badge>
                    )}
                  </Button>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        {/* COLUNA 3: Conteúdo - flex-1 */}
        <div className="flex-1 flex flex-col overflow-hidden bg-background/50 dark:bg-background/30">
          {currentPage ? (
            <Tabs value={selectedTab || ''} className="w-full h-full flex flex-col">
              <TabsContent value={currentPage.id} className="mt-0 flex-1 overflow-auto">
                <div className="h-full flex flex-col">
                  {/* Header integrado ao conteúdo - melhorado */}
                  {currentPage.description && (
                    <div className="flex-shrink-0 px-6 py-4 bg-gradient-to-r from-muted/30 via-background to-muted/30 dark:from-muted/20 dark:via-background dark:to-muted/20 border-b border-border/60 dark:border-border/40">
                      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                      {currentPage.icon && (
                            <div className="flex-shrink-0 mt-0.5">
                          {React.createElement(currentPage.icon, { 
                                className: "h-5 w-5 text-primary" 
                          })}
                        </div>
                      )}
                          <div className="flex-1 min-w-0">
                            <h2 className="text-base font-semibold text-foreground mb-1">
                              {currentPage.label}
                            </h2>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                          {currentPage.description}
                        </p>
                          </div>
                      </div>
                      
                        <div className="flex items-center gap-3 flex-shrink-0">
                      {/* Seletor de instâncias e botão para whatsapp-setup */}
                      {currentPage.id === 'whatsapp-setup' && (
                            <div className="flex items-center gap-2">
                          {/* Seletor de Instâncias (quando houver múltiplas) */}
                          {setupInstances.length > 1 && (
                            <Select
                              value={selectedSetupInstance || ''}
                              onValueChange={(value) => {
                                setSelectedSetupInstance(value);
                                // Disparar evento para o EvolutionN8nSetup
                                window.dispatchEvent(new CustomEvent('evolution-setup-select-instance', {
                                  detail: { instanceId: value }
                                }));
                              }}
                            >
                                  <SelectTrigger className="w-auto min-w-[160px] max-w-[280px] h-8 text-xs bg-background">
                                <SelectValue placeholder="Selecionar instância" />
                              </SelectTrigger>
                              <SelectContent>
                                {setupInstances.map((instance) => (
                                  <SelectItem key={instance.id} value={instance.id} className="group/item">
                                    <div className="flex items-center gap-2 text-xs w-full">
                                      <span className="flex-shrink-0">{instance.name}</span>
                                      <div className="flex items-center gap-1.5 ml-auto">
                                        <div className="relative w-12 h-1.5 bg-secondary group-data-[highlighted]/item:bg-white/90 dark:group-data-[highlighted]/item:bg-white/30 rounded-full overflow-hidden transition-all duration-200">
                                          <div 
                                            className="absolute inset-y-0 left-0 bg-primary/60 group-data-[highlighted]/item:bg-green-500 dark:group-data-[highlighted]/item:bg-green-400 transition-all duration-300"
                                            style={{ width: `${instance.progress}%` }}
                                          />
                                        </div>
                                        <span className="text-[10px] font-medium text-primary dark:text-primary group-data-[highlighted]/item:text-white min-w-[28px] transition-colors duration-200">
                                          {instance.progress}%
                                        </span>
                                      </div>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                          
                          <Button
                            variant="outline"
                            size="sm"
                                className="h-8 px-3 text-xs text-primary dark:text-primary transition-all duration-200 hover:scale-105 active:scale-95 bg-gradient-to-r from-primary/5 to-primary/10 hover:from-primary hover:to-primary-gradient dark:from-primary/10 dark:to-primary/15 dark:hover:from-primary dark:hover:to-primary-gradient hover:text-white hover:shadow-lg border-primary/20 dark:border-primary/30 hover:border-primary dark:hover:border-primary"
                            onClick={() => {
                              // Disparar evento customizado para o EvolutionN8nSetup
                              window.dispatchEvent(new CustomEvent('evolution-setup-new-instance'));
                            }}
                          >
                            <Plus className="h-3.5 w-3.5 mr-1.5" />
                            Novo Setup
                          </Button>
                        </div>
                      )}
                      
                      {currentPage.badge && (
                            <Badge variant="secondary" className="flex-shrink-0 text-[10px] py-1 px-2 bg-primary/15 text-primary dark:text-primary font-medium border-primary/20">
                          {currentPage.badge}
                        </Badge>
                      )}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Componente da integração - com melhor espaçamento */}
                  <div className="flex-1 overflow-auto">
                    <div className="p-6 max-w-7xl mx-auto space-y-6 min-h-full">
                  <div className="animate-fade-in">
                    {currentPage.component && React.createElement(currentPage.component)}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted/50 dark:bg-muted/30 flex items-center justify-center mx-auto mb-4">
                <SettingsIcon className="h-8 w-8 text-muted-foreground/50 dark:text-muted-foreground/40" />
                </div>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 font-medium">Selecione uma configuração</p>
              <p className="text-xs text-muted-foreground/70 dark:text-muted-foreground/60 mt-1">Escolha uma opção no menu lateral</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
