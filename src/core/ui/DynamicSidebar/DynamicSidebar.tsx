// @ts-nocheck
/**
 * Dynamic Sidebar - 100% Genérico e Portável
 * 
 * Sidebar completamente dinâmico que carrega itens de menu automaticamente
 * dos módulos registrados. Zero hardcoding, 100% reutilizável.
 * 
 * Design Premium com:
 * - Hierarquia visual clara e elegante (Sistema → Área → Módulo)
 * - Cores diferenciadas por sistema com gradientes sutis
 * - Animações suaves e transições fluidas
 * - Estados hover/active aprimorados com glassmorphism
 * - Espaçamento otimizado e consistente
 * - Tipografia refinada com pesos e tamanhos hierárquicos
 * - Indicadores visuais (badges, contadores) elegantes
 * - Separadores visuais sutis entre sistemas
 * - Efeitos de profundidade e sombras suaves
 * - Acessibilidade completa com focus states
 */

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  useSidebar,
} from "@/core/ui/library/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/core/ui/library/hover-card";
import { SIDEBAR_THEME, getSidebarItemClassName } from "./sidebar-utils"
import { Separator } from "@/core/ui/library/separator";
import { 
  ChevronRight, 
  Circle, 
  Loader2,
  Settings
} from 'lucide-react';
import { useGroupedModuleMenu } from '@/core/systems/module-loader';
import { usePrefetchRoute } from '@/core/hooks/usePrefetchRoute';
import { initializeApp } from '@/core/systems/bootstrap';
import { SYSTEMS, getArea } from '@/core/systems/module-loader/systemMapping';
import { cn } from '@/core/ui/utils';

// Mapeamento de ícones dinâmico via systemMapping.ts

// --- Sidebar Design System (The "Core") ---
// Centralizing all visual tokens to eliminate hardcoding and residue.

// Sidebar Theme moved to sidebar-utils.ts




export interface DynamicSidebarProps {
  /** Label do grupo de menu */
  groupLabel?: string;
  /** Auto-inicializar módulos */
  autoInit?: boolean;
  /** Mostrar loading state */
  showLoading?: boolean;
  /** Classe CSS adicional */
  className?: string;
  /** Comportamento de colapso do sidebar */
  collapsible?: "offcanvas" | "icon" | "none";
  /** Variante visual do sidebar */
  variant?: "sidebar" | "floating" | "inset";
}




// --- Dynamic Theme Injection ---
// Generates CSS variables for each system to bypass Tailwind JIT issues
// and ensure correct color fidelity.
const SidebarSystemStyles = () => {
  const styles = Object.entries(SYSTEMS).map(([key, config]) => {
    const palette = config.theme.palette;
    if (!palette) return ''; // Fallback
    
    return `
      [data-system-id="${key}"] {
        --sys-primary: ${palette.primary};
        --sys-text-main: ${palette.textMain};
        --sys-text-secondary: ${palette.textMainDark}; /* Fallback key */
        --sys-text-icon: ${palette.textIcon};
        --sys-bg-gradient: ${palette.bgGradient};
        --sys-icon-bg: ${palette.iconBgGradient};
        --sys-border: ${palette.borderColor};
      }
      .dark [data-system-id="${key}"] {
        --sys-text-main: ${palette.textMainDark};
        --sys-text-icon: ${palette.textSecondary}; /* Lighter icon in dark mode */
        --sys-bg-gradient: ${palette.bgGradientDark || palette.bgGradient};
        --sys-border: ${palette.borderColorDark || palette.borderColor};
      }
    `;
  }).join('\n');

  return <style dangerouslySetInnerHTML={{ __html: styles }} />;
};

/**
 * Sidebar 100% Dinâmico
 * 
 * Carrega automaticamente os itens de menu de todos os módulos registrados.
 * Não precisa de configuração manual.
 * 
 * @example
 * ```tsx
 * // Uso básico
 * <DynamicSidebar />
 * 
 * // Com customização
 * <DynamicSidebar 
 *   groupLabel="Meu Menu"
 *   autoInit={true}
 * />
 * ```
 */
export function DynamicSidebar({
  groupLabel = 'Menu Principal',
  autoInit = true,
  showLoading = true,
  className,
  collapsible = "offcanvas",
  variant = "sidebar"
}: DynamicSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const groupedMenus = useGroupedModuleMenu();
  const prefetchRoute = usePrefetchRoute();
  const { setOpenMobile, isMobile } = useSidebar();
  const [expandedSystem, setExpandedSystem] = useState<string | null>(null);
  const [expandedArea, setExpandedArea] = useState<string | null>(null);

  console.log('[DynamicSidebar] 🎯 Renderizando:', {
    autoInit,
    groupedMenusCount: groupedMenus?.length || 0,
    groupLabel
  });

  // Auto-inicializar se solicitado
  useEffect(() => {
    console.log('[DynamicSidebar] 🚀 useEffect autoInit:', { autoInit });
    if (autoInit) {
      initializeApp();
    }
  }, [autoInit]);

  // Função para verificar se rota está ativa
  const isActive = (path: string) => location.pathname === path;
  
  // Função para navegar e fechar sidebar apenas em mobile
  const handleNavigation = (path: string) => {
    // Verificar se é a mesma rota (apenas query params diferentes)
    const currentPath = location.pathname;
    const newPath = path.split('?')[0]; // Remover query params para comparação
    
    // Se for a mesma rota, não fechar o menu (apenas atualizar URL)
    if (currentPath === newPath) {
      navigate(path);
      return; // Não fechar o menu se for a mesma rota
    }
    
    // Se for rota diferente, navegar e fechar em mobile
    navigate(path);
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  // Loading state
  if (showLoading && groupedMenus.length === 0) {
    return (
      <Sidebar className={className} collapsible={collapsible} variant={variant}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Carregando...</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="flex items-center justify-center p-6">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  // Sem items
  if (!groupedMenus || groupedMenus.length === 0) {
    return (
      <Sidebar className={className} collapsible={collapsible} variant={variant}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className={cn("p-6 text-muted-foreground text-center", SIDEBAR_THEME.variants.root.fontSize)}>
                Nenhum módulo registrado
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar className={cn(
      "border-r border-border/40 bg-background/95 backdrop-blur-sm",
      "shadow-[0_0_20px_rgba(0,0,0,0.05)] dark:shadow-[0_0_20px_rgba(0,0,0,0.3)]",
      "z-50",
      className
    )} collapsible={collapsible} variant={variant}>
      <SidebarSystemStyles />
      <SidebarContent className={cn("gap-0 py-2")}>
        {/* Renderizar por Sistema */}
        {groupedMenus.map((systemGroup, systemIndex) => {
          const systemStyle = SYSTEMS[systemGroup.system as keyof typeof SYSTEMS]?.theme || SYSTEMS['sistema'].theme;
          const SystemIcon = SYSTEMS[systemGroup.system as keyof typeof SYSTEMS]?.icon || Settings;
          const isSystemExpanded = expandedSystem === systemGroup.system;
          const systemKey = systemGroup.system;
          const totalItems = systemGroup.areas.reduce((sum, area) => sum + area.menuItems.length, 0);

                return (
            <React.Fragment key={systemKey}>
              {/* Separador elegante entre sistemas */}
              {systemIndex > 0 && (
                <div className="relative mx-3 my-0.5 group-data-[collapsible=icon]:hidden">
                  <Separator className="bg-gradient-to-r from-transparent via-border/50 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-px w-12 bg-gradient-to-r from-transparent via-muted-foreground/30 to-transparent" />
                  </div>
                </div>
              )}
              
              <SidebarGroup 
                data-system-id={systemKey}
                className={cn("transition-all duration-300 group-data-[collapsible=icon]:p-0", SIDEBAR_THEME.variants.root.padding)}
              >
                <Collapsible
                  open={isSystemExpanded}
                  onOpenChange={(isOpen) => setExpandedSystem(isOpen ? systemKey : null)}
                >
                  <TooltipProvider disableHoverableContent>
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger asChild>
                        <CollapsibleTrigger asChild>
                          <SidebarGroupLabel 
                      className={cn(
                        SIDEBAR_THEME.animations,
                        SIDEBAR_THEME.variants.system.height,
                        SIDEBAR_THEME.variants.system.padding,
                        SIDEBAR_THEME.variants.system.fontSize,
                        SIDEBAR_THEME.variants.system.fontWeight,
                        SIDEBAR_THEME.variants.system.container,
                        "cursor-pointer",
                        systemStyle.bgColor,
                        systemStyle.hoverBg,
                        "border border-transparent hover:border-current/30",
                        "group/system relative overflow-hidden",
                        "hover:shadow-md",
                        isSystemExpanded && systemStyle.glow,
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2",
                        "group-data-[collapsible=icon]:!mt-0 group-data-[collapsible=icon]:!opacity-100 group-data-[collapsible=icon]:!p-1 group-data-[collapsible=icon]:!mx-auto group-data-[collapsible=icon]:!w-10 group-data-[collapsible=icon]:!h-10 group-data-[collapsible=icon]:justify-center"
                      )}
                      style={{
                        backgroundImage: 'var(--sys-bg-gradient)',
                        borderColor: 'var(--sys-border)'
                      }}
                    >
                      {/* Efeito de brilho sutil no hover */}
                      <div 
                        data-slot="hover-gradient"
                        className={cn(
                        "absolute inset-0 opacity-0 group-hover/system:opacity-100 transition-opacity duration-300",
                        systemStyle.gradient
                      )} />
                      
                      <div className="relative flex items-center justify-between w-full group-data-[collapsible=icon]:justify-center">
                        <div className={cn("flex items-center flex-1 min-w-0 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center", SIDEBAR_THEME.variants.root.gap)}>
                          <div 
                            data-slot="icon-container"
                            className={cn(
                            SIDEBAR_THEME.decorations.iconContainer,
                            systemStyle.gradient,
                            "group-hover/system:scale-110 group-hover/system:rotate-3"
                          )}
                          style={{ backgroundImage: 'var(--sys-icon-bg)' }}
                          >
                            <SystemIcon 
                              data-slot="system-icon"
                              className={cn(
                                SIDEBAR_THEME.variants.system.iconSize,
                                SIDEBAR_THEME.animations,
                                systemStyle.color,
                                "group-hover/system:scale-110"
                              )} 
                              style={{ color: 'var(--sys-text-icon)' }}
                              />
                          </div>
                          <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                            <span 
                              data-slot="system-text"
                              className={cn(
                                SIDEBAR_THEME.variants.system.fontSize,
                                SIDEBAR_THEME.variants.system.fontWeight,
                                "block truncate leading-none pb-0.5", // Added leading-none + padding fix
                                systemStyle.textColor,
                                "group-hover/system:font-bold"
                              )}
                              style={{ color: 'var(--sys-text-main)' }}
                              >
                              {systemGroup.systemName}
                            </span>
                            {systemGroup.systemDescription && (
                              <span className={cn(SIDEBAR_THEME.variants.nested.fontSize, "text-muted-foreground/70 -mt-0.5 block truncate leading-none")}>
                                {systemGroup.systemDescription}
                              </span>
                            )}
                          </div>
                          {totalItems > 0 && (
                            <span className={cn(
                              "ml-auto font-bold px-2 py-0.5 rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                              SIDEBAR_THEME.variants.nested.fontSize,
                              systemStyle.textColor,
                              "bg-background/80 border-border/20",
                              "transition-all duration-300",
                              "group-hover/system:bg-background group-hover/system:scale-105",
                              "group-data-[collapsible=icon]:hidden"
                            )}>
                              {totalItems}
                            </span>
                          )}
                        </div>
                        <ChevronRight 
                          data-slot="chevron"
                          className={cn(
                            SIDEBAR_THEME.variants.system.iconSize,
                            SIDEBAR_THEME.animations,
                            "ml-2 flex-shrink-0",
                            systemStyle.color,
                            "opacity-50 group-hover/system:opacity-100",
                            isSystemExpanded && "rotate-90 opacity-100 scale-110",
                            "group-data-[collapsible=icon]:hidden"
                          )} 
                          style={{ color: 'var(--sys-text-icon)' }}
                          />
                      </div>
                    </SidebarGroupLabel>
                  </CollapsibleTrigger>
                </TooltipTrigger>
                <TooltipContent side="right" align="center" hidden={!isMobile && collapsible !== "icon"}>
                  {systemGroup.systemName || systemGroup.system}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
                  
                  <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1 data-[state=open]:slide-in-from-top-1 overflow-hidden">
                    <SidebarGroupContent className="mt-1 space-y-0.5 pl-1">
                      {/* Renderizar Áreas dentro do Sistema */}
                      {systemGroup.areas.map((area) => {
                        const isAreaExpanded = expandedArea === `${systemKey}-${area.area}`;
                        const areaKey = `${systemKey}-${area.area}`;

                        // Verificar se a área tem apenas um item e esse item representa a própria área
                        // Se sim, renderizar diretamente o item sem a área intermediária
                        const hasSingleItemMatchingArea = area.menuItems.length === 1 && 
                          (area.menuItems[0].id === area.area || 
                           area.menuItems[0].label.toLowerCase() === area.areaName.toLowerCase());

                        if (hasSingleItemMatchingArea) {
                          // Renderizar diretamente o item sem área intermediária
                          const menuItem = area.menuItems[0];
                          const Icon = menuItem.icon;
                          const hasChildren = menuItem.children && menuItem.children.length > 0;
                          const isItemActive = menuItem.path ? isActive(menuItem.path) : false;

                          return (
                            <div key={areaKey} className="space-y-1">
                              {hasChildren ? (
                                // Item com submenu - renderizar diretamente
                                <Collapsible 
                                  className="group/item" 
                                  open={isAreaExpanded}
                                  onOpenChange={(isOpen) => setExpandedArea(isOpen ? areaKey : null)}
                                >
                                  <HoverCard openDelay={0} closeDelay={100}>
                                    <HoverCardTrigger asChild>
                                      <CollapsibleTrigger asChild>
                                        <SidebarMenuButton 
                                          data-sidebar="menu-button"
                                          className={getSidebarItemClassName({
                                            isActive: isItemActive || isAreaExpanded,
                                            systemStyle,
                                            className: cn(
                                              "group/item",
                                              SIDEBAR_THEME.variants.root.height,
                                              SIDEBAR_THEME.variants.root.padding,
                                              SIDEBAR_THEME.variants.root.container,
                                              "hover:translate-x-1 hover:shadow-sm", 
                                              // Remove default open styles which were causing conflict
                                              "data-[state=open]:!bg-none",
                                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                            )
                                          })}
                                          style={{
                                            color: (isItemActive || isAreaExpanded) ? 'var(--sys-text-main)' : undefined
                                          }}
                                      >
                                        <div className={cn("flex items-center flex-1 min-w-0 group-data-[collapsible=icon]:justify-center", SIDEBAR_THEME.variants.root.gap)}>
                                          {Icon && (
                                            <div 
                                              data-slot="icon-container"
                                              className={cn(
                                                SIDEBAR_THEME.decorations.iconContainer,
                                                "group-data-[collapsible=icon]:!bg-transparent group-data-[collapsible=icon]:!shadow-none",
                                                (isItemActive || isAreaExpanded)
                                                  ? cn("bg-current/15 text-current") 
                                                  : cn("bg-muted/30 text-muted-foreground group-hover/item:bg-current/10 group-hover/item:text-current"),
                                                "transition-all duration-300"
                                              )}>
                                              <Icon className={cn(
                                                SIDEBAR_THEME.variants.root.iconSize,
                                                SIDEBAR_THEME.animations,
                                                "flex-shrink-0 text-current group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5",
                                                (isItemActive || isAreaExpanded) ? "scale-110" : "opacity-70 group-hover/item:opacity-100"
                                              )} />
                                            </div>
                                          )}
                                          <span className={cn(
                                            SIDEBAR_THEME.variants.root.fontSize,
                                            SIDEBAR_THEME.variants.root.fontWeight,
                                            SIDEBAR_THEME.animations,
                                            "flex-1 min-w-0 truncate group-data-[collapsible=icon]:hidden"
                                          )}>
                                            {menuItem.label}
                                          </span>
                                        </div>
                                        <div className={cn("flex items-center group-data-[collapsible=icon]:hidden", SIDEBAR_THEME.variants.nested.gap)}>
                                          {(menuItem.badge || (hasChildren && menuItem.children!.length > 0)) && (
                                            <span 
                                              data-slot="badge"
                                              className={cn(
                                                "ml-auto font-bold px-2 py-0.5 rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                                SIDEBAR_THEME.variants.nested.fontSize,
                                                systemStyle.textColor,
                                                "bg-background/80 border-border/20",
                                                "transition-all duration-300",
                                                "group-hover/item:scale-105"
                                              )}>
                                              {menuItem.badge || menuItem.children!.length}
                                            </span>
                                          )}
                                        <ChevronRight 
                                          data-slot="chevron"
                                          className={cn(
                                            SIDEBAR_THEME.variants.root.iconSize,
                                            SIDEBAR_THEME.animations,
                                            "flex-shrink-0",
                                            systemStyle.color,
                                            "opacity-50 group-hover/item:opacity-100",
                                            "group-data-[state=open]/item:rotate-90 group-data-[state=open]/item:opacity-100 group-data-[state=open]/item:scale-110"
                                          )} />
                                        </div>
                                      </SidebarMenuButton>
                                      </CollapsibleTrigger>
                                    </HoverCardTrigger>
                                    <HoverCardContent side="right" align="start" className="w-56 p-2 z-[60]" hidden={!isMobile && collapsible !== "icon"}>
                                      <div className="font-semibold text-sm mb-2 px-2 text-foreground/80">{menuItem.label}</div>
                                      <Separator className="mb-2" />
                                      <SidebarMenuSub className="space-y-1 relative border-none border-l-0 pl-0 ml-0 gap-1 w-full flex flex-col items-start pr-0">
                                        {menuItem.children?.map((child) => (
                                          <div key={child.id} className="w-full">
                                            {/* We rely on regular render for the items but style them to look good inside HoverCard */}
                                            <span 
                                              className={cn(
                                                "block w-full text-left text-sm py-1.5 px-2 rounded-md hover:bg-muted/50 cursor-pointer pointer-events-auto",
                                                isActive(child.path) && "bg-muted text-foreground font-medium"
                                              )}
                                              onClick={() => {
                                                if (child.path) window.location.href = child.path;
                                              }}
                                            >
                                              {child.label}
                                            </span>
                                          </div>
                                        ))}
                                      </SidebarMenuSub>
                                    </HoverCardContent>
                                  </HoverCard>
                                  
                                  <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden group-data-[collapsible=icon]:hidden">
                                    <SidebarMenuSub className="ml-4 mt-2 space-y-1 relative">
                                      {/* Linha indicadora vertical com gradiente */}
                                      <div className={cn(SIDEBAR_THEME.decorations.indicatorLine, "absolute left-0 top-0 bottom-0 bg-gradient-to-b from-primary/40 via-primary/20 to-transparent")} />
                                      
                                      {(() => {
                                        // Agrupar children por 'group' se existir
                                        const children = menuItem.children!;
                                        const grouped = children.reduce((acc, child) => {
                                          const group = child.group || 'default';
                                          if (!acc[group]) {
                                            acc[group] = [];
                                          }
                                          acc[group].push(child);
                                          return acc;
                                        }, {} as Record<string, typeof children>);
                                        
                                        const groups = Object.entries(grouped);
                                        const hasGroups = groups.length > 1;
                                        
                                        return groups.map(([groupName, groupItems], groupIndex) => {
                                          const isLastGroup = groupIndex === groups.length - 1;
                                          
                                          return (
                                            <React.Fragment key={groupName}>
                                              {/* Separador entre grupos (exceto antes do primeiro) */}
                                              {hasGroups && groupIndex > 0 && (
                                                <div className="relative my-2 mx-2">
                                                  <Separator className="bg-gradient-to-r from-transparent via-border/40 to-transparent" />
                                                  <div className="absolute inset-0 flex items-center justify-center">
                                                    <div className="h-px w-8 bg-gradient-to-r from-transparent via-muted-foreground/20 to-transparent" />
                                                  </div>
                                                </div>
                                              )}
                                              
                                              {/* Label do grupo (apenas se houver múltiplos grupos) */}
                                              {hasGroups && (
                                                <div className={SIDEBAR_THEME.decorations.groupHeader}>
                                                  {groupName === 'modulo' ? 'Módulos' : groupName === 'core' ? 'Sistema' : groupName}
                                                </div>
                                              )}
                                              
                                              {/* Itens do grupo */}
                                              {groupItems.map((child, childIndex) => {
                                                const ChildIcon = child.icon || Circle;
                                                const isChildActive = child.path ? isActive(child.path) : false;
                                                const hasGrandChildren = child.children && child.children.length > 0;
                                                
                                                return (
                                                  <React.Fragment key={child.id}>
                                                    {hasGrandChildren ? (
                                                      // Sub-submenu (children de children)
                                                      <Collapsible className="group/subitem w-full">
                                                        <CollapsibleTrigger asChild>
                                                          <SidebarMenuSubButton 
                                                            data-sidebar="menu-button"
                                                            className={getSidebarItemClassName({
                                                                isActive: isChildActive,
                                                                systemStyle,
                                                                className: cn(
                                                                  SIDEBAR_THEME.animations,
                                                                  SIDEBAR_THEME.variants.nested.height,
                                                                  SIDEBAR_THEME.variants.nested.padding,
                                                                  SIDEBAR_THEME.variants.nested.container,
                                                                  SIDEBAR_THEME.variants.nested.border,
                                                                  SIDEBAR_THEME.effects.glass,
                                                                  "w-full justify-start cursor-pointer transition-all duration-300",
                                                                  "hover:translate-x-1 hover:shadow-sm",
                                                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                                                )
                                                              })}
                                                            style={{
                                                              animationDelay: `${childIndex * 25}ms`, // Keep default animation
                                                              color: isChildActive ? 'var(--sys-text-main)' : undefined
                                                            }}
                                                          >
                                                              <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.nested.gap)}>
                                                                <div 
                                                                  data-slot="icon-container"
                                                                 className={cn(
                                                                   SIDEBAR_THEME.decorations.iconContainer,
                                                                   isChildActive 
                                                                     ? cn("bg-current/15 text-current") 
                                                                     : cn("bg-muted/30 text-muted-foreground group-hover/subitem:bg-current/10 group-hover/subitem:text-current"),
                                                                   "transition-all duration-300"
                                                                 )}>
                                                                <ChildIcon className={cn(
                                                                                                                                     SIDEBAR_THEME.variants.nested.iconSize,
                                                                  SIDEBAR_THEME.animations,
                                                                  "flex-shrink-0 text-current",
                                                                  isChildActive ? "scale-110" : "opacity-70 group-hover/subitem:opacity-100",
                                                                  !child.icon && "opacity-50"
                                                                )} />
                                                              </div>
                                                              <span className={cn(
                                                                SIDEBAR_THEME.variants.nested.fontSize,
                                                                SIDEBAR_THEME.variants.nested.fontWeight,
                                                                SIDEBAR_THEME.animations,
                                                                "truncate flex-1",
                                                                isChildActive ? systemStyle.textColor : "text-muted-foreground group-hover/subitem:text-foreground"
                                                              )}>
                                                                {child.label}
                                                              </span>
                                                              {(child.badge || (hasGrandChildren && child.children!.length > 0)) && (
                                                                <span 
                                                                  data-slot="badge"
                                                                  className={cn(
                                                                    "ml-auto font-bold rounded-full flex-shrink-0 backdrop-blur-sm border",
                                                                    SIDEBAR_THEME.variants.nested.badgeSize,
                                                                    SIDEBAR_THEME.variants.nested.badgeSize,
                                      isChildActive 
                                        ? cn("bg-current/15 border-current/40", systemStyle.textColor, systemStyle.color) 
                                        : cn("bg-current/10 border-current/20 text-muted-foreground group-hover/subitem:text-[--sys-text-main]")
                                    )}>
                                                                  {child.badge || child.children!.length}
                                                                </span>
                                                              )}
                                                            </div>
                                                            <ChevronRight className={cn(
                                                                                                                             SIDEBAR_THEME.variants.nested.iconSize,
                                                               SIDEBAR_THEME.animations,
                                                               "ml-2 flex-shrink-0",
                                                               systemStyle.color,
                                                              "opacity-40 group-hover/subitem:opacity-70",
                                                              "group-data-[state=open]/subitem:rotate-90 group-data-[state=open]/subitem:opacity-100"
                                                            )} />
                                                          </SidebarMenuSubButton>
                                                        </CollapsibleTrigger>
                                                        
                                                        <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1 data-[state=open]:slide-in-from-top-1 overflow-hidden">
                                                          <div className="ml-2 mt-1.5 space-y-1">
                                                            {child.children!.map((grandChild, grandChildIndex) => {
                                                              const GrandChildIcon = grandChild.icon || Circle;
                                                              const isGrandChildActive = grandChild.path ? isActive(grandChild.path) : false;
                                                              
                                                              return (
                                                                <SidebarMenuSubButton 
                                                                  key={grandChild.id}
                                                                  data-sidebar="menu-button"
                                                                  asChild
                                                                  isActive={isGrandChildActive}
                                                                  className={cn(
                                                                    SIDEBAR_THEME.animations,
                                                                    SIDEBAR_THEME.variants.nested.height,
                                                                    SIDEBAR_THEME.variants.nested.padding,
                                                                    SIDEBAR_THEME.variants.nested.container,
                                                                    SIDEBAR_THEME.variants.nested.border,
                                                                    SIDEBAR_THEME.effects.glass,
                                                                    "w-full h-auto",
                                                                    isGrandChildActive && cn(systemStyle.bgColor, systemStyle.textColor, "font-medium shadow-md border-current/20"),
                                                                    !isGrandChildActive && cn(systemStyle.hoverBg, "text-muted-foreground"),
                                                                    "hover:translate-x-1 hover:shadow-md",
                                                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2",
                                                                    "group/subsubitem"
                                                                  )}
                                                                  style={{
                                                                    animationDelay: `${(childIndex * 25) + (grandChildIndex * 20)}ms`
                                                                  }}
                                                                >
                                                                  <Link 
                                                                    to={grandChild.path || '#'} 
                                                                    onClick={() => setOpenMobile(false)}
                                                                    className={cn("flex items-center w-full", SIDEBAR_THEME.variants.nested.gap)}
                                                                  >
                                                                    <div 
                                                                      data-slot="icon-container"
                                                                      className={cn(
                                                                      SIDEBAR_THEME.decorations.iconContainer,
                                                                      systemStyle.color,
                                                                      "bg-background/60 dark:bg-background/40",
                                                                      isGrandChildActive 
                                                                        ? "bg-current/15 shadow-sm" 
                                                                        : "group-hover/subsubitem:bg-current/10 group-hover/subsubitem:shadow-sm"
                                                                    )}>
                                                                      <GrandChildIcon className={cn(
                                                                        SIDEBAR_THEME.variants.nested.iconSize,
                                                                        SIDEBAR_THEME.animations,
                                                                        "flex-shrink-0 text-current",
                                                                        isGrandChildActive 
                                                                          ? "scale-110" 
                                                                          : "opacity-60 group-hover/subsubitem:opacity-90",
                                                                        !grandChild.icon && "opacity-40"
                                                                      )} />
                                                                    </div>
                                                                    <span className={cn(
                                                                      SIDEBAR_THEME.variants.nested.fontSize,
                                                                      SIDEBAR_THEME.variants.nested.fontWeight,
                                                                      SIDEBAR_THEME.animations,
                                                                      "truncate flex-1",
                                                                      isGrandChildActive ? systemStyle.textColor : "text-muted-foreground group-hover/subsubitem:text-foreground"
                                                                    )}>
                                                                      {grandChild.label}
                                                                    </span>
                                                                    {grandChild.badge && (
                                                                      <span className={cn(
                                                                        SIDEBAR_THEME.variants.nested.badgeSize,
                                                                        SIDEBAR_THEME.animations,
                                                                        "ml-auto font-bold rounded-full flex-shrink-0",
                                                                        "backdrop-blur-sm border",
                                                                        systemStyle.textColor,
                                                                        "bg-current/15 border-current/20",
                                                                        "transition-all duration-300",
                                                                        "group-hover/subsubitem:scale-110 group-hover/subsubitem:bg-current/25"
                                                                      )}>
                                                                        {grandChild.badge}
                                                                      </span>
                                                                    )}
                                                                  </Link>
                                                                </SidebarMenuSubButton>
                                                              );
                                                            })}
                                                          </div>
                                                        </CollapsibleContent>
                                                      </Collapsible>
                                                    ) : (
                                                      // Submenu simples (sem children)
                                                      <TooltipProvider disableHoverableContent>
                                                        <Tooltip key={child.id} delayDuration={0}>
                                                          <TooltipTrigger asChild>
                                                            <SidebarMenuSubButton 
                                                              data-sidebar="menu-button"
                                                              asChild
                                                              isActive={isChildActive}
                                                              className={getSidebarItemClassName({
                                                                  isActive: isChildActive,
                                                                  systemStyle,
                                                                  className: cn(
                                                                    SIDEBAR_THEME.variants.nested.height,
                                                                    SIDEBAR_THEME.variants.nested.padding,
                                                                    SIDEBAR_THEME.variants.nested.container,
                                                                    "w-full justify-start cursor-pointer transition-all duration-300",
                                                                    SIDEBAR_THEME.variants.nested.border,
                                                                    "backdrop-blur-sm",
                                                                    "hover:translate-x-1 hover:shadow-sm",
                                                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1",
                                                                    "group/subitem"
                                                                  )
                                                                })}
                                                              style={{
                                                                animationDelay: `${childIndex * 25}ms`,
                                                                color: isChildActive ? 'var(--sys-text-main)' : undefined
                                                              }}
                                                            >
                                                              <Link 
                                                                to={child.path || '#'} 
                                                                onClick={() => setOpenMobile(false)}
                                                                className={cn("flex items-center w-full", SIDEBAR_THEME.variants.nested.gap)}
                                                              >
                                                                 <div 
                                                                   data-slot="icon-container"
                                                                   className={cn(
                                                                     SIDEBAR_THEME.decorations.iconContainer,
                                                                     isChildActive 
                                                                       ? cn("bg-current/15 text-current") 
                                                                       : cn("bg-muted/30 text-muted-foreground group-hover/subitem:bg-current/10 group-hover/subitem:text-current"),
                                                                     "transition-all duration-300"
                                                                   )}>
                                                                  <ChildIcon className={cn(
                                                                                                                                       SIDEBAR_THEME.variants.nested.iconSize,
                                                                       SIDEBAR_THEME.animations,
                                                                       "flex-shrink-0 text-current group-data-[collapsible=icon]:w-5 group-data-[collapsible=icon]:h-5",
                                                                  isChildActive ? "scale-110" : "opacity-70 group-hover/subitem:opacity-100",
                                                                  !child.icon && "opacity-50"
                                                                )} />
                                                              </div>
                                                              <span className={cn(
                                                                                                                             SIDEBAR_THEME.variants.nested.fontSize,
                                                                 SIDEBAR_THEME.animations,
                                                                 "flex-1 min-w-0 group-data-[collapsible=icon]:hidden",
                                                                "font-semibold",
                                                                isChildActive ? systemStyle.textColor : "text-muted-foreground group-hover/subitem:text-foreground"
                                                              )}>
                                                                {child.label}
                                                              </span>
                                                              {child.badge && (
                                                                <span className={cn(
                                                                  SIDEBAR_THEME.variants.nested.badgeSize,
                                                                  "ml-auto font-bold rounded-full flex-shrink-0 backdrop-blur-sm border group-data-[collapsible=icon]:hidden",
                                                                  systemStyle.textColor,
                                                                  "bg-current/15 border-current/20",
                                                                  "transition-all duration-300",
                                                                  "group-hover/subitem:scale-110 group-hover/subitem:bg-current/25"
                                                                )}>
                                                                  {child.badge}
                                                                </span>
                                                              )}
                                                            </Link>
                                                          </SidebarMenuSubButton>
                                                          </TooltipTrigger>
                                                          <TooltipContent side="right" align="center" hidden={!isMobile && collapsible !== "icon"}>
                                                            {child.label}
                                                          </TooltipContent>
                                                        </Tooltip>
                                                      </TooltipProvider>
                                                    )}
                                                  </React.Fragment>
                                                );
                                              })}
                                            </React.Fragment>
                                          );
                                        });
                                      })()}
                                    </SidebarMenuSub>
                                  </CollapsibleContent>
                                </Collapsible>
                              ) : (
                                // Item simples - renderizar diretamente
                                  <SidebarMenuButton 
                                    data-sidebar="menu-button"
                                    isActive={isItemActive}
                                    onMouseEnter={() => menuItem.path && prefetchRoute(menuItem.path)}
                                    onFocus={() => menuItem.path && prefetchRoute(menuItem.path)}
                                    onClick={() => menuItem.path && handleNavigation(menuItem.path)}
                                    className={getSidebarItemClassName({
                                      isActive: isItemActive,
                                      systemStyle,
                                      className: cn(
                                        SIDEBAR_THEME.animations,
                                        SIDEBAR_THEME.variants.root.height,
                                        SIDEBAR_THEME.variants.root.padding,
                                        SIDEBAR_THEME.variants.root.container,
                                        "h-auto cursor-pointer transition-all duration-300",
                                        "border border-transparent hover:border-border/50",
                                        "backdrop-blur-sm",
                                        "group/item",
                                        "hover:translate-x-1 hover:shadow-sm",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                      )
                                    })}
                                  >
                                  <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.root.gap)}>
                                    {Icon && (
                                      <div 
                                        data-slot="icon-container"
                                        className={cn(
                                          SIDEBAR_THEME.decorations.iconContainer,
                                          isItemActive 
                                            ? cn("bg-current/15 text-current") 
                                            : cn("bg-muted/30 text-muted-foreground group-hover/item:bg-current/10 group-hover/item:text-current"),
                                          "transition-all duration-300"
                                        )}>
                                        <Icon className={cn(
                                          SIDEBAR_THEME.variants.root.iconSize,
                                          SIDEBAR_THEME.animations,
                                          "flex-shrink-0 text-current",
                                          isItemActive ? "scale-110" : "opacity-70 group-hover/item:opacity-100"
                                        )} />
                                      </div>
                                    )}
                                    <span className={cn(
                                      SIDEBAR_THEME.variants.root.fontSize,
                                      SIDEBAR_THEME.variants.root.fontWeight,
                                      SIDEBAR_THEME.animations,
                                      "truncate flex-1"
                                    )}>
                                      {menuItem.label}
                                    </span>
                                  </div>
                                    <div className={cn("flex items-center", SIDEBAR_THEME.variants.nested.gap)}>
                                      {(menuItem.badge || (hasChildren && menuItem.children!.length > 0)) && (
                                        <span className={cn(
                                          "ml-auto font-bold px-2 py-0.5 rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                          SIDEBAR_THEME.variants.nested.fontSize,
                                          isItemActive ? systemStyle.textColor : "text-muted-foreground group-hover/item:text-[--sys-text-main]",
                                          "bg-background/80 border-border/20",
                                          "transition-all duration-300",
                                          "group-hover/item:bg-background group-hover/item:scale-105"
                                        )}>
                                          {menuItem.badge || menuItem.children!.length}
                                        </span>
                                      )}
                                    </div>
                                </SidebarMenuButton>
                              )}
                            </div>
                          );
                        }

                        // Renderizar área normalmente com múltiplos itens
                        return (
                          <div key={areaKey} className="space-y-1">
                            <Collapsible
                              open={isAreaExpanded}
                              onOpenChange={(isOpen) => setExpandedArea(isOpen ? areaKey : null)}
                            >
                              <CollapsibleTrigger asChild>
                                <SidebarMenuButton 
                                  data-sidebar="menu-button"
                                  className={getSidebarItemClassName({
                                    isActive: isAreaExpanded,
                                    systemStyle,
                                    className: cn(
                                      SIDEBAR_THEME.variants.root.height,
                                      SIDEBAR_THEME.variants.root.padding,
                                      SIDEBAR_THEME.variants.root.container,
                                      "justify-start cursor-pointer transition-all duration-300",
                                      "group/area",
                                      SIDEBAR_THEME.effects.glass,
                                      "hover:translate-x-1 hover:shadow-sm",
                                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                    )
                                  })}>
                                  <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.root.gap)}>
                                    {(() => {
                                      const areaInfo = getArea(systemGroup.system as unknown, area.area);
                                      const AreaIcon = areaInfo?.icon || Circle;
                                      return (
                                        <div 
                                          data-slot="icon-container"
                                          className={cn(
                                            SIDEBAR_THEME.decorations.iconContainer, 
                                            isAreaExpanded 
                                              ? cn("bg-current/15 text-current") 
                                              : cn("bg-muted/30 text-muted-foreground group-hover/area:bg-current/10 group-hover/area:text-current"), 
                                            "transition-all duration-300"
                                          )}>
                                          <AreaIcon 
                                            data-slot="system-icon"
                                            className={cn(
                                            SIDEBAR_THEME.variants.root.iconSize,
                                            SIDEBAR_THEME.animations,
                                            "flex-shrink-0 text-current",
                                            isAreaExpanded ? "scale-110" : "opacity-70 group-hover/area:opacity-100"
                                          )} />
                                        </div>
                                      );
                                    })()}
                                    <span 
                                      data-slot="system-text"
                                      className="truncate flex-1">{area.areaName}</span>
                                  </div>
                                  <div className={cn("flex items-center", SIDEBAR_THEME.variants.nested.gap)}>
                                      {area.menuItems.length > 0 && (
                                        <span className={cn(
                                          "ml-auto font-bold px-2 py-0.5 rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                          SIDEBAR_THEME.variants.nested.fontSize,
                                          isAreaExpanded ? systemStyle.textColor : "text-muted-foreground group-hover/area:text-[--sys-text-main]",
                                          "bg-background/80 border-border/20",
                                          "transition-all duration-300",
                                          "group-hover/area:bg-background group-hover/area:scale-105"
                                        )}>
                                          {area.menuItems.length}
                                        </span>
                                      )}
                                    <ChevronRight 
                                      data-slot="chevron"
                                      className={cn(
                                      SIDEBAR_THEME.variants.root.iconSize,
                                      SIDEBAR_THEME.animations,
                                      "flex-shrink-0 opacity-40 group-hover/area:opacity-100",
                                      isAreaExpanded && "rotate-90 opacity-100 scale-110"
                                    )} />
                                  </div>
                                </SidebarMenuButton>
                              </CollapsibleTrigger>
                              
                              <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                <SidebarMenu className="ml-2 mt-1 space-y-0.5">
                                  {/* Renderizar Itens de Menu dentro da Área */}
                                  {area.menuItems.map((menuItem) => {
                                    const Icon = menuItem.icon;
                                    const hasChildren = menuItem.children && menuItem.children.length > 0;
                                    const isItemActive = menuItem.path ? isActive(menuItem.path) : false;

                                    return (
                                      <SidebarMenuItem key={menuItem.id}>
                                        {hasChildren ? (
                                          // Item com submenu
                                          <Collapsible className="group/item">
                                            <CollapsibleTrigger asChild>
                                              <SidebarMenuButton 
                                                data-sidebar="menu-button"
                                                className={cn(
                                                  SIDEBAR_THEME.animations,
                                                  SIDEBAR_THEME.variants.root.height,
                                                  SIDEBAR_THEME.variants.root.padding,
                                                  SIDEBAR_THEME.variants.root.container,
                                                  SIDEBAR_THEME.variants.root.border,
                                                  SIDEBAR_THEME.effects.glass,
                                                  "w-full justify-between h-auto",
                                                  "bg-muted/20 hover:bg-muted/50 dark:bg-muted/10 dark:hover:bg-muted/30",
                                                  "group-hover/item:shadow-md group-hover/item:translate-x-0.5",
                                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
                                                )}
                                              >
                                                <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.root.gap)}>
                                                  {Icon && (
                                                      <div 
                                                        data-slot="icon-container"
                                                        className={cn(
                                                          SIDEBAR_THEME.decorations.iconContainer,
                                                          "bg-background/50 group-hover/item:bg-primary/10 transition-colors duration-300",
                                                          SIDEBAR_THEME.animations
                                                        )}>
                                                      <Icon className={cn(
                                                        "flex-shrink-0 text-muted-foreground group-hover/item:text-primary group-hover/item:scale-110",
                                                        SIDEBAR_THEME.variants.nested.iconSize,
                                                        SIDEBAR_THEME.animations
                                                      )} />
                                                    </div>
                                                  )}
                                                  <span className={cn(
                                                    SIDEBAR_THEME.variants.nested.fontSize,
                                                    SIDEBAR_THEME.variants.nested.fontWeight,
                                                    SIDEBAR_THEME.animations,
                                                    "truncate group-hover/item:bg-foreground/5"
                                                  )}>
                                                    {menuItem.label}
                                                  </span>
                                                  {(menuItem.badge || (hasChildren && menuItem.children!.length > 0)) && (
                                                    <span className={cn(
                                                      SIDEBAR_THEME.variants.nested.badgeSize,
                                                      "ml-auto font-bold rounded-full flex-shrink-0 border backdrop-blur-sm",
                                                      systemStyle.textColor,
                                                      "bg-current/15 border-current/20",
                                                      "transition-all duration-300",
                                                      "group-hover/item:scale-110 group-hover/item:bg-current/25"
                                                    )}>
                                                      {menuItem.badge || menuItem.children!.length}
                                                    </span>
                                                  )}
                                                </div>
                                                <ChevronRight 
                                                  data-slot="chevron"
                                                  className={cn(
                                                  SIDEBAR_THEME.variants.root.iconSize,
                                                  SIDEBAR_THEME.animations,
                                                  "ml-2 flex-shrink-0",
                                                  "text-muted-foreground opacity-50 group-hover/item:opacity-100",
                                                  "group-data-[state=open]/item:rotate-90 group-data-[state=open]/item:opacity-100 group-data-[state=open]/item:scale-110"
                                                )} />
                                              </SidebarMenuButton>
                                            </CollapsibleTrigger>
                                            
                                            <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                              <SidebarMenuSub className="ml-4 mt-2 space-y-1 relative">
                                                {/* Linha indicadora vertical com gradiente */}
                                                <div className={cn(SIDEBAR_THEME.decorations.indicatorLine, "absolute left-0 top-0 bottom-0 bg-gradient-to-b from-primary/40 via-primary/20 to-transparent")} />
                                                
                                                {(() => {
                                                  // Agrupar children por 'group' se existir
                                                  const children = menuItem.children!;
                                                  const grouped = children.reduce((acc, child) => {
                                                    const group = child.group || 'default';
                                                    if (!acc[group]) {
                                                      acc[group] = [];
                                                    }
                                                    acc[group].push(child);
                                                    return acc;
                                                  }, {} as Record<string, typeof children>);
                                                  
                                                  const groups = Object.entries(grouped);
                                                  const hasGroups = groups.length > 1;
                                                  
                                                  return groups.map(([groupName, groupItems], groupIndex) => {
                                                    return (
                                                      <React.Fragment key={groupName}>
                                                        {/* Separador entre grupos (exceto antes do primeiro) */}
                                                        {hasGroups && groupIndex > 0 && (
                                                          <div className="relative my-2 mx-2">
                                                            <Separator className="bg-gradient-to-r from-transparent via-border/40 to-transparent" />
                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                              <div className="h-px w-8 bg-gradient-to-r from-transparent via-muted-foreground/20 to-transparent" />
                                                            </div>
                                                          </div>
                                                        )}
                                                        
                                                        {/* Label do grupo (apenas se houver múltiplos grupos) */}
                                                        {hasGroups && (
                                                          <div className={SIDEBAR_THEME.decorations.groupHeader}>
                                                            {groupName === 'modulo' ? 'Módulos' : groupName === 'core' ? 'Sistema' : groupName}
                                                          </div>
                                                        )}
                                                        
                                                        {/* Itens do grupo */}
                                                        {groupItems.map((child, childIndex) => {
                                        const ChildIcon = child.icon || Circle; // Ícone padrão se não houver
                                        const isChildActive = child.path ? isActive(child.path) : false;
                                        const hasGrandChildren = child.children && child.children.length > 0;
                                        
                                        return (
                                          <SidebarMenuItem key={child.id} className="relative pl-3">
                                            {/* Indicador de nível - bolinha */}
                                            <div className={cn(
                                              SIDEBAR_THEME.decorations.indicatorDot.nested,
                                              "absolute left-0 top-1/2 -translate-y-1/2 transition-all duration-300",
                                              isChildActive
                                                ? "bg-primary scale-125 shadow-[0_0_6px_hsl(var(--primary)/0.5)]" 
                                                : "bg-muted-foreground/30 group-hover/subitem:bg-primary/50 group-hover/subitem:scale-110"
                                            )} />
                                            
                                            {hasGrandChildren ? (
                                              // Sub-submenu (children de children)
                                              <Collapsible className="group/subitem w-full">
                                                <CollapsibleTrigger asChild>
                                                   <SidebarMenuSubButton 
                                                     data-sidebar="menu-button"
                                                     className={cn(
                                                       SIDEBAR_THEME.animations,
                                                       SIDEBAR_THEME.variants.nested.height,
                                                       SIDEBAR_THEME.variants.nested.padding,
                                                       SIDEBAR_THEME.variants.nested.container,
                                                       "w-full justify-between h-auto",
                                                       "bg-muted/30 hover:bg-muted/60 dark:bg-muted/20 dark:hover:bg-muted/30",
                                                       "border border-transparent hover:border-border/40",
                                                       "backdrop-blur-sm",
                                                       isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                       "hover:translate-x-0.5 hover:shadow-sm",
                                                       "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
                                                     )}
                                                     style={{
                                                       animationDelay: `${childIndex * 25}ms`
                                                     }}
                                                   >
                                                     <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.root.gap)}>
                                                       <div 
                                                         data-slot="icon-container"
                                                         className={cn(
                                                         SIDEBAR_THEME.decorations.iconContainer,
                                                         isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                       )}>
                                                         <ChildIcon className={cn(
                                                                                                                              SIDEBAR_THEME.variants.nested.iconSize,
                                                                   SIDEBAR_THEME.animations,
                                                                   "flex-shrink-0",
                                                           isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                           !child.icon && "opacity-50"
                                                         )} />
                                                       </div>
                                                       <span className={cn(
                                                         SIDEBAR_THEME.variants.nested.fontSize,
                                                         SIDEBAR_THEME.variants.nested.fontWeight,
                                                         SIDEBAR_THEME.animations,
                                                         "flex-1 min-w-0"
                                                       )}>
                                                         {child.label}
                                                       </span>
                                                        {(child.badge || (hasGrandChildren && child.children!.length > 0)) && (
                                                          <span 
                                                            data-slot="badge"
                                                            className={cn(
                                                              "ml-auto font-bold rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                                              SIDEBAR_THEME.variants.nested.badgeSize,
                                                              systemStyle.textColor,
                                                              "bg-background/80 border-border/20",
                                                              "transition-all duration-300",
                                                              "group-hover/subitem:bg-background group-hover/subitem:scale-105"
                                                          )}>
                                                            {child.badge || child.children!.length}
                                                          </span>
                                                        )}
                                                     </div>
                                                     <ChevronRight 
                                                       data-slot="chevron"
                                                       className={cn(
                                                       SIDEBAR_THEME.variants.nested.iconSize,
                                                       SIDEBAR_THEME.animations,
                                                       "ml-2 flex-shrink-0",
                                                       "text-muted-foreground opacity-40 group-hover/subitem:opacity-70",
                                                       "group-data-[state=open]/subitem:rotate-90 group-data-[state=open]/subitem:opacity-100"
                                                     )} />
                                                   </SidebarMenuSubButton>
                                                </CollapsibleTrigger>
                                                
                                                <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                                  <div className="ml-4 mt-1 space-y-0.5 pl-3 relative">
                                                    {/* Linha indicadora para sub-submenu */}
                                                    <div className={cn(SIDEBAR_THEME.decorations.indicatorLine, "absolute left-0 top-0 bottom-0 bg-gradient-to-b from-primary/20 via-primary/10 to-transparent")} />
                                                    
                                                    {child.children!.map((grandChild, grandChildIndex) => {
                                                      const GrandChildIcon = grandChild.icon || Circle; // Ícone padrão se não houver
                                                      const isGrandChildActive = grandChild.path ? isActive(grandChild.path) : false;
                                                      
                                                      return (
                                                        <div key={grandChild.id} className="relative pl-3">
                                                          {/* Indicador menor para sub-submenu */}
                                                          <div className={cn(
                                                            SIDEBAR_THEME.decorations.indicatorDot.sub,
                                                            "absolute left-0 top-1/2 -translate-y-1/2 transition-all duration-300",
                                                            isGrandChildActive 
                                                              ? "bg-primary/80 scale-125" 
                                                              : "bg-muted-foreground/20 group-hover/subsubitem:bg-primary/40"
                                                          )} />
                                                          
                                                          <SidebarMenuSubButton 
                                                            asChild
                                                            isActive={isGrandChildActive}
                                                            className={cn(
                                                                                                                         SIDEBAR_THEME.variants.nested.height,
                                                           SIDEBAR_THEME.variants.nested.padding,
                                                           SIDEBAR_THEME.variants.nested.container,
                                                           "w-full justify-start h-auto",
                                                              "transition-all duration-300 ease-out",
                                                              "bg-muted/10 hover:bg-muted/25 dark:bg-muted/5 dark:hover:bg-muted/12",
                                                              "border border-transparent hover:border-border/30",
                                                              "backdrop-blur-sm",
                                                              isGrandChildActive && "bg-primary/10 text-primary font-semibold border-primary/20 shadow-sm",
                                                              "hover:translate-x-0.5 hover:shadow-sm",
                                                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2",
                                                              "group/subsubitem"
                                                            )}
                                                            style={{
                                                              animationDelay: `${(childIndex * 25) + (grandChildIndex * 15)}ms`
                                                            }}
                                                          >
                                                            <Link 
                                                              to={grandChild.path || '#'} 
                                                              onClick={() => setOpenMobile(false)}
                                                              className={cn("flex items-center w-full", SIDEBAR_THEME.variants.nested.gap)}
                                                            >
                                                              <div 
                                                                data-slot="icon-container"
                                                                className={cn(
                                                                SIDEBAR_THEME.decorations.iconContainer,
                                                                isGrandChildActive ? "bg-primary/20" : "bg-muted/20 group-hover/subsubitem:bg-primary/10"
                                                              )}>
                                                                <GrandChildIcon className={cn(
                                                                  SIDEBAR_THEME.variants.nested.iconSize,
                                                                  SIDEBAR_THEME.animations,
                                                                  "flex-shrink-0",
                                                                  isGrandChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subsubitem:text-primary/70",
                                                                  !grandChild.icon && "opacity-50"
                                                                )} />
                                                              </div>
                                                              <span className={cn(
                                                                SIDEBAR_THEME.variants.nested.fontSize,
                                                                SIDEBAR_THEME.variants.nested.fontWeight,
                                                                SIDEBAR_THEME.animations,
                                                                "flex-1 min-w-0"
                                                              )}>
                                                                {grandChild.label}
                                                              </span>
                                                              {grandChild.badge && (
                                                                <span 
                                                                  data-slot="badge"
                                                                  className={cn(
                                                                  "ml-auto font-bold rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                                                  SIDEBAR_THEME.variants.nested.badgeSize,
                                                                  systemStyle.textColor,
                                                                  "bg-background/80 border-border/20",
                                                                  "transition-all duration-300",
                                                                  "group-hover/subsubitem:bg-background group-hover/subsubitem:scale-105"
                                                                )}>
                                                                  {grandChild.badge}
                                                                </span>
                                                              )}
                                                            </Link>
                                                          </SidebarMenuSubButton>
                                                        </div>
                                                      );
                                                    })}
                                                  </div>
                                                </CollapsibleContent>
                                              </Collapsible>
                                            ) : (
                                              // Submenu simples (sem children)
                                              <SidebarMenuSubButton 
                                                asChild
                                                isActive={isChildActive}
                                                className={cn(
                                                  SIDEBAR_THEME.animations,
                                                  SIDEBAR_THEME.variants.nested.height,
                                                  SIDEBAR_THEME.variants.nested.padding,
                                                  SIDEBAR_THEME.variants.nested.container,
                                                  "w-full justify-start h-auto",
                                                  "bg-muted/15 hover:bg-muted/35 dark:bg-muted/8 dark:hover:bg-muted/18",
                                                  "border border-transparent hover:border-border/25",
                                                  "backdrop-blur-sm",
                                                  isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                  "hover:translate-x-0.5 hover:shadow-sm",
                                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2",
                                                  "group/subitem"
                                                )}
                                                style={{
                                                  animationDelay: `${childIndex * 25}ms`
                                                }}
                                              >
                                                <Link 
                                                  to={child.path || '#'} 
                                                  onClick={() => setOpenMobile(false)}
                                                  className="flex items-center gap-2.5 w-full"
                                                >
                                                  <div 
                                                    data-slot="icon-container"
                                                    className={cn(
                                                    SIDEBAR_THEME.decorations.iconContainer,
                                                    isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                  )}>
                                                    <ChildIcon className={cn(
                                                                                                                         SIDEBAR_THEME.variants.nested.iconSize,
                                                                   SIDEBAR_THEME.animations,
                                                                   "flex-shrink-0",
                                                      isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                      !child.icon && "opacity-50"
                                                    )} />
                                                  </div>
                                                    <span className={cn(
                                                                                                                   SIDEBAR_THEME.variants.nested.fontSize,
                                                             SIDEBAR_THEME.animations,
                                                             "flex-1 min-w-0",
                                                    isChildActive && "font-semibold"
                                                  )}>
                                                    {child.label}
                                                  </span>
                                                  {child.badge && (
                                                    <span 
                                                      data-slot="badge"
                                                      className={cn(
                                                      "ml-auto font-bold rounded-full flex-shrink-0 backdrop-blur-sm border",
                                                      SIDEBAR_THEME.variants.nested.badgeSize,
                                                      isChildActive 
                                                        ? "bg-primary/25 text-primary border-primary/40" 
                                                        : "bg-primary/12 text-primary/70 border-primary/20"
                                                    )}>
                                                      {child.badge}
                                                    </span>
                                                  )}
                                                </Link>
                                              </SidebarMenuSubButton>
                                            )}
                                          </SidebarMenuItem>
                                        );
                                      })}
                                                      </React.Fragment>
                                                    );
                                                  });
                                                })()}
                                              </SidebarMenuSub>
                                            </CollapsibleContent>
                      </Collapsible>
                    ) : (
                      // Item simples
                        <SidebarMenuButton 
                                             data-sidebar="menu-button"
                                             isActive={isItemActive}
                                             onMouseEnter={() => menuItem.path && prefetchRoute(menuItem.path)}
                                             onFocus={() => menuItem.path && prefetchRoute(menuItem.path)}
                                             onClick={() => menuItem.path && handleNavigation(menuItem.path)}
                                             className={cn(
                                               SIDEBAR_THEME.animations,
                                               SIDEBAR_THEME.variants.root.height,
                                               SIDEBAR_THEME.variants.root.padding,
                                               SIDEBAR_THEME.variants.root.container,
                                               SIDEBAR_THEME.variants.root.border,
                                               SIDEBAR_THEME.effects.glass,
                                               SIDEBAR_THEME.variants.root.padding,
                                               SIDEBAR_THEME.variants.root.height,
                                               "justify-start h-auto",
                                               "bg-muted/30 hover:bg-muted/60 dark:bg-muted/20 dark:hover:bg-muted/30",
                                               isItemActive && SIDEBAR_THEME.effects.activeGlow,
                                               "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
                                             )}
                                           >
                                             <div className={cn("flex items-center flex-1 min-w-0", SIDEBAR_THEME.variants.root.gap)}>
                                               {Icon && (
                                                 <div 
                                                   data-slot="icon-container"
                                                   className={cn(
                                                   SIDEBAR_THEME.decorations.iconContainer,
                                                   isItemActive ? "bg-primary/10" : "bg-background/50 group-hover:bg-primary/10"
                                                 )}>
                                                   <Icon className={cn(
                                                     SIDEBAR_THEME.variants.root.iconSize,
                                                     SIDEBAR_THEME.animations,
                                                     "flex-shrink-0",
                                                     isItemActive ? "text-primary scale-110" : "text-muted-foreground group-hover/item:text-primary group-hover/item:scale-110"
                                                   )} />
                                                 </div>
                                               )}
                                                <span className={cn(
                                                                                                     SIDEBAR_THEME.variants.root.fontSize,
                                                   SIDEBAR_THEME.variants.root.fontWeight,
                                                   SIDEBAR_THEME.animations,
                                                   "flex-1 min-w-0 truncate",
                                                  isItemActive && "text-primary shadow-sm"
                                                )}>
                                                 {menuItem.label}
                                               </span>
                                               {(menuItem.badge || (hasChildren && menuItem.children!.length > 0)) && (
                                                 <span 
                                                   data-slot="badge"
                                                   className={cn(
                                                     "ml-auto font-bold px-2 py-0.5 rounded-full flex-shrink-0 border shadow-sm backdrop-blur-sm",
                                                     SIDEBAR_THEME.variants.root.badgeSize,
                                                     systemStyle.textColor,
                                                     "bg-background/80 border-border/20",
                                                     "transition-all duration-300",
                                                     "group-hover/item:bg-background group-hover/item:scale-105"
                                                   )}>
                                                   {menuItem.badge || menuItem.children!.length}
                                                 </span>
                                               )}
                                             </div>
                       </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
                              </CollapsibleContent>
                            </Collapsible>
                          </div>
                        );
                      })}
          </SidebarGroupContent>
                  </CollapsibleContent>
                </Collapsible>
        </SidebarGroup>
            </React.Fragment>
          );
        })}
      </SidebarContent>
    </Sidebar>
  );
}

export default DynamicSidebar;



