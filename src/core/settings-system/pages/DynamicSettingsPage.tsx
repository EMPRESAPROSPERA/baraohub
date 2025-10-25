/**
 * Página de Configurações Dinâmica - Layout 3 Colunas Minimalista
 * 
 * Design limpo e profissional com foco no conteúdo
 */

import React, { useMemo, useState } from 'react';
import { useModuleSettings } from '@/core/module-loader';
import { Tabs, TabsContent } from '@/core/ui/library/tabs';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { 
  Loader2, 
  Settings as SettingsIcon
} from 'lucide-react';

export function DynamicSettingsPage() {
  const { settingsPages, isLoading } = useModuleSettings();
  
  // Estado para controlar módulo selecionado
  const [selectedModule, setSelectedModule] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<string | null>(null);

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

  // Definir módulo e aba inicial
  React.useEffect(() => {
    if (!selectedModule && sortedModules.length > 0) {
      const firstModule = sortedModules[0];
      setSelectedModule(firstModule);
      const firstSettings = settingsByModule[firstModule];
      if (firstSettings?.length > 0) {
        // Se primeiro item tem children, selecionar o primeiro child
        const firstPage = firstSettings[0];
        if (firstPage.children && firstPage.children.length > 0) {
          setSelectedTab(firstPage.children[0].id);
        } else {
          setSelectedTab(firstPage.id);
        }
      }
    }
  }, [sortedModules, settingsByModule, selectedModule]);

  // Loading state
  if (isLoading) {
    return (
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-slate-50 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-slate-200/60 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="text-sm text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  const currentSettings = selectedModule ? settingsByModule[selectedModule] || [] : [];
  
  // Buscar página atual (pode estar em children)
  const currentPage = React.useMemo(() => {
    for (const page of currentSettings) {
      if (page.id === selectedTab) return page;
      if (page.children) {
        const child = page.children.find(c => c.id === selectedTab);
        if (child) return child;
      }
    }
    return undefined;
  }, [currentSettings, selectedTab]);

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-slate-50 via-white to-slate-50 mx-4 mb-2 rounded-2xl overflow-hidden shadow-lg border border-slate-200/60">
      {/* Header */}
      <div className="border-b border-slate-200/60 bg-gradient-to-r from-blue-50/50 via-white to-purple-50/50 px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <SettingsIcon className="h-6 w-6 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Configurações
            </h1>
            <p className="text-sm text-slate-600">
              Gerencie as configurações e integrações do sistema
            </p>
          </div>
        </div>
      </div>

      {/* Layout de 3 Colunas */}
      <div className="flex-1 flex overflow-hidden">
        {/* COLUNA 1: Módulos - 200px */}
        <div className="w-[200px] border-r border-slate-200/60 flex-shrink-0 bg-white/50">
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
                        ? 'bg-primary/10 text-primary font-medium hover:bg-primary/20'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }
                    `}
                    onClick={() => {
                      setSelectedModule(moduleName);
                      if (moduleSettings.length > 0) {
                        const firstPage = moduleSettings[0];
                        // Se tem children, selecionar primeiro child
                        if (firstPage.children && firstPage.children.length > 0) {
                          setSelectedTab(firstPage.children[0].id);
                        } else {
                          setSelectedTab(firstPage.id);
                        }
                      }
                    }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="truncate">{moduleName}</span>
                      <Badge 
                        variant="outline" 
                        className={`text-xs flex-shrink-0 ${isActive ? 'border-primary/30 text-primary' : ''}`}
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
        <div className="w-[240px] border-r border-slate-200/60 flex-shrink-0 bg-white/50">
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
                      {page.children!.map((child) => {
                        const ChildIcon = child.icon;
                        const isActive = selectedTab === child.id;
                        
                        return (
                          <Button
                            key={child.id}
                            variant="ghost"
                            className={`
                              w-full justify-start gap-2.5 h-auto py-2 px-3 pl-6 text-sm rounded-lg transition-all
                              ${isActive
                                ? 'bg-primary/10 text-primary font-medium'
                                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                              }
                            `}
                            onClick={() => setSelectedTab(child.id)}
                          >
                            {ChildIcon && (
                              <ChildIcon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-primary' : ''}`} />
                            )}
                            <span className="text-left truncate flex-1">
                              {child.label}
                            </span>
                            {child.badge && (
                              <Badge 
                                variant="outline" 
                                className={`text-xs flex-shrink-0 ${isActive ? 'border-primary/30 text-primary' : ''}`}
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
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }
                    `}
                    onClick={() => setSelectedTab(page.id)}
                  >
                    {Icon && (
                      <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-primary' : ''}`} />
                    )}
                    <span className="text-left truncate flex-1">
                      {page.label}
                    </span>
                    {page.badge && (
                      <Badge 
                        variant="outline" 
                        className={`text-xs flex-shrink-0 ${isActive ? 'border-primary/30 text-primary' : ''}`}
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
        <div className="flex-1 flex flex-col overflow-hidden bg-white/50">
          {currentPage ? (
            <Tabs value={selectedTab || ''} className="w-full h-full flex flex-col">
              <TabsContent value={currentPage.id} className="mt-0 flex-1 overflow-auto">
                <div className="p-6 max-w-5xl mx-auto space-y-4 min-h-full">
                  {/* Header integrado ao conteúdo - mais discreto */}
                  {currentPage.description && (
                    <div className="flex items-start gap-2.5 pb-4 border-b">
                      {currentPage.icon && (
                        <div className="mt-1">
                          {React.createElement(currentPage.icon, { 
                            className: "h-4 w-4 text-primary" 
                          })}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {currentPage.description}
                        </p>
                      </div>
                      {currentPage.badge && (
                        <Badge variant="secondary" className="flex-shrink-0 text-xs">
                          {currentPage.badge}
                        </Badge>
                      )}
                    </div>
                  )}
                  
                  {/* Componente da integração */}
                  <div className="animate-fade-in">
                    {currentPage.component && React.createElement(currentPage.component)}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <SettingsIcon className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm text-muted-foreground font-medium">Selecione uma configuração</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Escolha uma opção no menu lateral</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
