// @ts-nocheck
/**
 * Página de Visão Geral dos Módulos
 * 
 * Exibe todos os módulos instalados no sistema organizados hierarquicamente:
 * Sistema → Área → Módulo
 * 
 * Reflete a nova estrutura hierárquica implementada no sistema.
 */

import React, { useState } from 'react';
import { useModulesList } from '../hooks/useModulesList';
import { useGroupedModules } from '../hooks/useGroupedModules';
import { Building2, CheckCircle2, ChevronDown, ChevronUp, Folder, FolderOpen, Layers, Menu, Package, Settings, Sliders, Sparkles, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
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
  const groupedModules = useGroupedModules();
  const { data: modulesWithRules = [] } = useModulesListWithRules();
  const [expandedSystems, setExpandedSystems] = useState<Set<string>>(new Set());
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [activeStatuses, setActiveStatuses] = useState<Record<string, boolean>>({});
  const [selectedModule, setSelectedModule] = useState<unknown | null>(null);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const activeModules = modules.filter(m => m.status === 'active').length;
  const totalSettings = modules.reduce((acc, m) => acc + (m.settingsCount || 0), 0);
  const totalMenus = modules.reduce((acc, m) => acc + (m.menuItemsCount || 0), 0);

  const toggleSystemExpanded = (systemId: string) => {
    setExpandedSystems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(systemId)) {
        newSet.delete(systemId);
      } else {
        newSet.add(systemId);
      }
      return newSet;
    });
  };

  const toggleAreaExpanded = (areaKey: string) => {
    setExpandedAreas(prev => {
      const newSet = new Set(prev);
      if (newSet.has(areaKey)) {
        newSet.delete(areaKey);
      } else {
        newSet.add(areaKey);
      }
      return newSet;
    });
  };

  const toggleModuleExpanded = (moduleId: string) => {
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

  const isModuleActive = (module: unknown) => {
    return activeStatuses[module.id] ?? (module.status === 'active');
  };

  const handleConfigureModule = (module: unknown) => {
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
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-gradient-to-br from-background via-muted/20 to-background dark:from-background dark:via-muted/10 dark:to-background mx-4 mb-2 rounded-2xl overflow-hidden shadow-2xl border border-border/40 dark:border-border/30 backdrop-blur-sm">
      {/* Header - Fixo com design melhorado */}
      <div className="relative border-b border-border/50 dark:border-border/30 bg-gradient-to-r from-primary/5 via-background to-primary-gradient/5 dark:from-primary/10 dark:via-background dark:to-primary-gradient/10 px-8 py-6 flex-shrink-0 overflow-hidden">
        {/* Decoração de fundo */}
        <div className="absolute inset-0 bg-grid-pattern opacity-5 dark:opacity-10" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary via-primary-gradient to-primary-gradient/80 flex items-center justify-center shadow-xl shadow-primary/20 dark:shadow-primary/30 transform transition-transform hover:scale-105">
                <Layers className="h-7 w-7 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold bg-gradient-to-r from-primary via-primary-gradient to-primary-gradient bg-clip-text text-transparent mb-1">
                Gerenciamento de Módulos
              </h1>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/90 flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary/60" />
                Gerencie status, permissões e configurações dos módulos do sistema
              </p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 dark:bg-muted/30 border border-border/30">
            <Zap className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">{modules.length} módulos</span>
          </div>
        </div>
      </div>

      {/* Content - Com scroll interno */}
      <div className="flex-1 overflow-auto p-8">
        <div className="space-y-8 max-w-7xl mx-auto">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        ) : (
          <>
            {/* Stats Cards - Design melhorado */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <Card className="group relative overflow-hidden border-border/40 dark:border-border/30 bg-gradient-to-br from-card to-card/80 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors" />
                <CardContent className="relative pt-6 pb-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary-gradient/20 dark:from-primary/30 dark:to-primary-gradient/30 flex items-center justify-center border border-primary/20">
                      <Package className="h-6 w-6 text-primary" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-semibold">Total</Badge>
                  </div>
                  <div className="text-4xl font-extrabold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent mb-1">
                    {modules.length}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/90">Módulos Instalados</p>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden border-border/40 dark:border-border/30 bg-gradient-to-br from-card to-card/80 hover:shadow-xl hover:shadow-green-500/5 transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-green-500/10 transition-colors" />
                <CardContent className="relative pt-6 pb-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-green-600/20 dark:from-green-500/30 dark:to-green-600/30 flex items-center justify-center border border-green-500/20">
                      <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-500" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-semibold bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">Ativo</Badge>
                  </div>
                  <div className="text-4xl font-extrabold text-green-600 dark:text-green-500 mb-1">
                    {activeModules}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/90">Módulos Ativos</p>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden border-border/40 dark:border-border/30 bg-gradient-to-br from-card to-card/80 hover:shadow-xl hover:shadow-purple-500/5 transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-purple-500/10 transition-colors" />
                <CardContent className="relative pt-6 pb-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/20 dark:from-purple-500/30 dark:to-purple-600/30 flex items-center justify-center border border-purple-500/20">
                      <Sliders className="h-6 w-6 text-purple-600 dark:text-purple-500" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-semibold bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20">Config</Badge>
                  </div>
                  <div className="text-4xl font-extrabold text-purple-600 dark:text-purple-500 mb-1">
                    {totalSettings}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/90">Configurações</p>
                </CardContent>
              </Card>

              <Card className="group relative overflow-hidden border-border/40 dark:border-border/30 bg-gradient-to-br from-card to-card/80 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/10 transition-colors" />
                <CardContent className="relative pt-6 pb-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/20 dark:from-blue-500/30 dark:to-blue-600/30 flex items-center justify-center border border-blue-500/20">
                      <Menu className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                    </div>
                    <Badge variant="secondary" className="text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20">Menu</Badge>
                  </div>
                  <div className="text-4xl font-extrabold text-blue-600 dark:text-blue-500 mb-1">
                    {totalMenus}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/90">Itens de Menu</p>
                </CardContent>
              </Card>
            </div>

            {/* Estrutura Hierárquica: Sistema → Área → Módulo */}
            {groupedModules.length > 0 ? (
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground dark:text-foreground mb-1">
                      Módulos Instalados
                    </h2>
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      Organizados hierarquicamente: Sistema → Área → Módulo
                    </p>
                  </div>
                  <Badge variant="outline" className="text-sm font-semibold px-3 py-1">
                    {modules.length} {modules.length === 1 ? 'módulo' : 'módulos'}
                  </Badge>
                </div>
                
                <div className="space-y-5">
                  {groupedModules.map((systemGroup) => {
                    const systemKey = `${systemGroup.system}`;
                    const isSystemExpanded = expandedSystems.has(systemKey);
                    const totalModulesInSystem = systemGroup.areas.reduce((sum, area) => sum + area.modules.length, 0);
                    
                    return (
                      <Card key={systemKey} className="group relative overflow-hidden border-border/50 dark:border-border/30 bg-card dark:bg-card/95 shadow-lg hover:shadow-xl transition-all duration-300">
                        {/* Barra lateral decorativa */}
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-primary-gradient to-primary-gradient/50" />
                        
                        {/* Sistema Header */}
                        <CardHeader 
                          className="cursor-pointer hover:bg-muted/40 dark:hover:bg-muted/20 transition-all duration-200 relative"
                          onClick={() => toggleSystemExpanded(systemKey)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 via-primary/15 to-primary-gradient/20 dark:from-primary/30 dark:via-primary/25 dark:to-primary-gradient/30 flex items-center justify-center border-2 border-primary/30 dark:border-primary/40 shadow-lg group-hover:scale-110 transition-transform duration-300">
                                  <Building2 className="h-7 w-7 text-primary dark:text-primary" />
                                </div>
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full border-2 border-background flex items-center justify-center">
                                  <span className="text-[10px] font-bold text-white">{totalModulesInSystem}</span>
                                </div>
                              </div>
                              <div>
                                <CardTitle className="text-xl font-bold text-foreground dark:text-foreground mb-1">
                                  {systemGroup.systemName}
                                </CardTitle>
                                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                                  {systemGroup.systemDescription}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="secondary" className="text-xs font-semibold px-3 py-1 bg-primary/10 text-primary border-primary/20">
                                {totalModulesInSystem} {totalModulesInSystem === 1 ? 'módulo' : 'módulos'}
                              </Badge>
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
                                isSystemExpanded 
                                  ? 'bg-primary/10 text-primary rotate-180' 
                                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
                              }`}>
                                <ChevronDown className="h-5 w-5" />
                              </div>
                            </div>
                          </div>
                        </CardHeader>

                        {/* Áreas do Sistema */}
                        {isSystemExpanded && (
                          <CardContent className="pt-0 pb-6 px-6">
                            <div className="space-y-4 mt-4">
                              {systemGroup.areas.map((area) => {
                                const areaKey = `${systemGroup.system}-${area.area}`;
                                const isAreaExpanded = expandedAreas.has(areaKey);
                                
                                return (
                                  <div key={areaKey} className="relative border border-border/40 dark:border-border/30 rounded-xl overflow-hidden bg-gradient-to-br from-muted/30 to-muted/10 dark:from-muted/20 dark:to-muted/5 shadow-md hover:shadow-lg transition-all duration-300">
                                    {/* Barra lateral da área */}
                                    <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary-gradient/60 to-primary/60" />
                                    
                                    {/* Área Header */}
                                    <div 
                                      className="p-4 cursor-pointer hover:bg-muted/50 dark:hover:bg-muted/30 transition-all duration-200 flex items-center justify-between group/area"
                                      onClick={() => toggleAreaExpanded(areaKey)}
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200 ${
                                          isAreaExpanded
                                            ? 'bg-primary/20 text-primary dark:bg-primary/30 dark:text-primary'
                                            : 'bg-muted/50 text-muted-foreground dark:bg-muted/30 dark:text-muted-foreground/70'
                                        }`}>
                                          {isAreaExpanded ? (
                                            <FolderOpen className="h-5 w-5" />
                                          ) : (
                                            <Folder className="h-5 w-5" />
                                          )}
                                        </div>
                                        <div>
                                          <h4 className="text-base font-bold text-foreground dark:text-foreground mb-0.5">
                                            {area.areaName}
                                          </h4>
                                          {area.areaDescription && (
                                            <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">
                                              {area.areaDescription}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <Badge variant="outline" className="text-xs font-semibold px-2.5 py-1 bg-background/50">
                                          {area.modules.length} {area.modules.length === 1 ? 'módulo' : 'módulos'}
                                        </Badge>
                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 ${
                                          isAreaExpanded 
                                            ? 'bg-primary/10 text-primary rotate-180' 
                                            : 'bg-muted text-muted-foreground group-hover/area:bg-muted/80'
                                        }`}>
                                          <ChevronDown className="h-4 w-4" />
                                        </div>
                                      </div>
                                    </div>

                                    {/* Módulos da Área */}
                                    {isAreaExpanded && (
                                      <div className="p-4 pt-0 space-y-3">
                                        {area.modules.map((moduleConfig) => {
                                          const module = modules.find(m => m.id === moduleConfig.id);
                                          if (!module) return null;
                                          
                                          const isActive = isModuleActive(module);
                                          const isModuleExpanded = expandedModules.has(module.id);
                                          
                                          return (
                                            <Card key={module.id} className="group/module relative overflow-hidden border-border/40 dark:border-border/30 bg-card dark:bg-card/95 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5">
                                              {/* Barra de status superior com gradiente */}
                                              <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                                                isActive 
                                                  ? 'bg-gradient-to-r from-primary via-primary-gradient to-primary shadow-lg shadow-primary/30' 
                                                  : 'bg-gradient-to-r from-muted-foreground/30 via-muted-foreground/20 to-muted-foreground/30'
                                              }`} />
                                              
                                              {/* Decoração de fundo */}
                                              {isActive && (
                                                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover/module:opacity-100 transition-opacity duration-300" />
                                              )}
                                              
                                              <CardContent className="pt-5 pb-4 px-5">
                                                {/* Header - Sempre visível */}
                                                <div 
                                                  className="flex items-start gap-4 cursor-pointer group-hover/module:opacity-90 transition-all duration-200"
                                                  onClick={() => toggleModuleExpanded(module.id)}
                                                >
                                                  {/* Ícone do módulo melhorado */}
                                                  <div className={`relative h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg transition-all duration-300 group-hover/module:scale-110 ${
                                                    isActive
                                                      ? 'bg-gradient-to-br from-primary/25 via-primary/20 to-primary-gradient/25 dark:from-primary/35 dark:via-primary/30 dark:to-primary-gradient/35 border-2 border-primary/40 dark:border-primary/50 shadow-primary/20' 
                                                      : 'bg-gradient-to-br from-muted/60 to-muted/40 dark:from-muted/40 dark:to-muted/30 border-2 border-border/40 dark:border-border/30'
                                                  }`}>
                                                    <Package className={`h-6 w-6 transition-all duration-200 ${
                                                      isActive 
                                                        ? 'text-primary dark:text-primary' 
                                                        : 'text-muted-foreground dark:text-muted-foreground/70'
                                                    }`} />
                                                    {isActive && (
                                                      <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background animate-pulse" />
                                                    )}
                                                  </div>
                                                  
                                                  {/* Info */}
                                                  <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2 mb-2">
                                                      <h3 className="font-bold text-base truncate text-foreground dark:text-foreground group-hover/module:text-primary transition-colors">
                                                        {module.name}
                                                      </h3>
                                                      <div className="flex items-center gap-2 flex-shrink-0">
                                                        <Badge 
                                                          variant={isActive ? 'default' : 'secondary'} 
                                                          className={`text-[11px] font-bold px-2 py-0.5 ${
                                                            isActive 
                                                              ? 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30 shadow-sm' 
                                                              : 'bg-muted text-muted-foreground dark:bg-muted/50 dark:text-muted-foreground/80 border-border/30'
                                                          }`}
                                                        >
                                                          {isActive ? 'Ativo' : 'Inativo'}
                                                        </Badge>
                                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 ${
                                                          isModuleExpanded 
                                                            ? 'bg-primary/10 text-primary rotate-180' 
                                                            : 'bg-muted/50 text-muted-foreground group-hover/module:bg-muted/80'
                                                        }`}>
                                                          <ChevronDown className="h-4 w-4" />
                                                        </div>
                                                      </div>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 line-clamp-2 leading-relaxed">
                                                      {module.description}
                                                    </p>
                                                  </div>
                                                </div>

                                                {/* Conteúdo Expandido */}
                                                {isModuleExpanded && (
                                                  <div className="space-y-5 mt-5 animate-in slide-in-from-top-2 duration-300">
                                                    <Separator className="bg-border/50" />
                                                    
                                                    {/* Section 1: Status e Controle */}
                                                    <div className="space-y-3">
                                                      {/* Toggle Ativar/Desativar */}
                                                      <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all shadow-md ${
                                                        isActive 
                                                          ? 'bg-gradient-to-br from-green-500/10 via-primary/5 to-primary-gradient/5 dark:from-green-500/15 dark:via-primary/10 dark:to-primary-gradient/10 border-green-500/30 dark:border-green-500/40' 
                                                          : 'bg-gradient-to-br from-muted/40 to-muted/20 dark:from-muted/30 dark:to-muted/15 border-border/50 dark:border-border/40'
                                                      }`}>
                                                        <div className="flex-1">
                                                          <Label 
                                                            htmlFor={`toggle-${module.id}`} 
                                                            className="cursor-pointer block"
                                                          >
                                                            <div className="flex items-center gap-2.5 mb-1.5">
                                                              <div className={`w-2.5 h-2.5 rounded-full ${isActive ? 'bg-green-500 animate-pulse shadow-lg shadow-green-500/50' : 'bg-muted-foreground'}`} />
                                                              <span className="font-bold text-sm text-foreground dark:text-foreground">
                                                                {isActive ? 'Módulo Ativo' : 'Módulo Inativo'}
                                                              </span>
                                                            </div>
                                                            <span className="text-xs text-muted-foreground dark:text-muted-foreground/80 ml-5 leading-relaxed">
                                                              {isActive ? 'Visível e operacional no sistema' : 'Oculto para todos os usuários'}
                                                            </span>
                                                          </Label>
                                                        </div>
                                                        <Switch
                                                          id={`toggle-${module.id}`}
                                                          checked={isActive}
                                                          onCheckedChange={() => toggleModuleActive(module.id, isActive)}
                                                          className="data-[state=checked]:bg-green-500 data-[state=checked]:dark:bg-green-500"
                                                        />
                                                      </div>
                                                    </div>

                                                    {/* Section 2: Informações Técnicas */}
                                                    <div className="space-y-3">
                                                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                                        <div className="w-1 h-4 bg-primary rounded-full" />
                                                        Informações Técnicas
                                                      </h4>
                                                      
                                                      {/* Grid de Info Técnicas */}
                                                      <div className="grid grid-cols-2 gap-3">
                                                        {/* Versão e ID */}
                                                        <div className="col-span-2 p-3 bg-gradient-to-br from-muted/60 to-muted/40 dark:from-muted/40 dark:to-muted/20 rounded-xl border border-border/50 dark:border-border/40 shadow-sm">
                                                          <div className="grid grid-cols-2 gap-3">
                                                            <div>
                                                              <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wider mb-1.5 font-semibold">Versão</p>
                                                              <p className="font-mono text-sm font-bold text-foreground dark:text-foreground">{module.version || '1.0.0'}</p>
                                                            </div>
                                                            <div>
                                                              <p className="text-[10px] text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wider mb-1.5 font-semibold">ID</p>
                                                              <code className="text-xs font-mono font-bold text-primary dark:text-primary bg-primary/10 px-2 py-1 rounded">{module.id}</code>
                                                            </div>
                                                          </div>
                                                        </div>

                                                        {/* Configurações */}
                                                        <div className="p-3 bg-gradient-to-br from-purple-500/15 to-purple-600/10 dark:from-purple-500/20 dark:to-purple-600/15 rounded-xl border-2 border-purple-500/30 dark:border-purple-500/40 shadow-md">
                                                          <p className="text-[10px] text-purple-700 dark:text-purple-400 uppercase tracking-wider mb-1 font-bold">Configurações</p>
                                                          <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-500">
                                                            {module.settingsCount || 0}
                                                          </p>
                                                        </div>

                                                        {/* Menus */}
                                                        <div className="p-3 bg-gradient-to-br from-blue-500/15 to-blue-600/10 dark:from-blue-500/20 dark:to-blue-600/15 rounded-xl border-2 border-blue-500/30 dark:border-blue-500/40 shadow-md">
                                                          <p className="text-[10px] text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-1 font-bold">Itens de Menu</p>
                                                          <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-500">
                                                            {module.menuItemsCount || 0}
                                                          </p>
                                                        </div>
                                                      </div>
                                                    </div>

                                                    {/* Section 3: Funcionalidades */}
                                                    {module.features && module.features.length > 0 && (
                                                      <div className="space-y-3">
                                                        <h4 className="text-xs font-bold text-muted-foreground dark:text-muted-foreground/80 uppercase tracking-wider flex items-center gap-2">
                                                          <div className="w-1 h-4 bg-primary-gradient rounded-full" />
                                                          Funcionalidades
                                                        </h4>
                                                        <div className="p-3 bg-gradient-to-br from-muted/50 to-muted/30 dark:from-muted/40 dark:to-muted/20 rounded-xl border border-border/50 dark:border-border/40 shadow-sm">
                                                          <div className="flex flex-wrap gap-2">
                                                            {module.features.slice(0, 6).map((feature, idx) => (
                                                              <Badge 
                                                                key={idx} 
                                                                variant="secondary" 
                                                                className="text-[10px] font-semibold bg-background dark:bg-background/90 border-border/40 dark:border-border/30 px-2.5 py-1 shadow-sm"
                                                              >
                                                                {feature}
                                                              </Badge>
                                                            ))}
                                                            {module.features.length > 6 && (
                                                              <Badge variant="outline" className="text-[10px] font-semibold border-primary/40 text-primary dark:border-primary/50 dark:text-primary bg-primary/5 px-2.5 py-1">
                                                                +{module.features.length - 6} mais
                                                              </Badge>
                                                            )}
                                                          </div>
                                                        </div>
                                                      </div>
                                                    )}

                                                    <Separator className="bg-border/50" />

                                                    {/* Section 4: Ações */}
                                                    <Button
                                                      variant="default"
                                                      size="sm"
                                                      className="w-full bg-gradient-to-r from-primary via-primary-gradient to-primary-gradient hover:from-primary/90 hover:via-primary-gradient/90 hover:to-primary-gradient/90 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] text-sm font-semibold h-10"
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
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </CardContent>
                        )}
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



