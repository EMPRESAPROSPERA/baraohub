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
import { Separator } from "@/core/ui/library/separator";
import { 
  ChevronRight, 
  Loader2, 
  Building2, 
  Users, 
  Factory, 
  UserCheck, 
  TrendingUp, 
  Calendar, 
  Calculator, 
  Settings,
  Sparkles,
  Circle,
  DollarSign,
  Package,
  Truck,
  ShoppingCart,
  FileText,
  BarChart3,
  Zap,
  Layers,
  Handshake,
  Gift,
  Target,
  Briefcase,
  FolderKanban,
  MoreHorizontal
} from 'lucide-react';
import { useGroupedModuleMenu } from '@/core/systems/module-loader';
import { initializeApp } from '@/core/systems/bootstrap';
import { cn } from '@/core/ui/utils';

// Mapeamento de ícones para áreas
const AREA_ICONS: Record<string, typeof Circle> = {
  // CRM
  'comercial': Users,
  'pos-venda': Handshake,
  
  // ERP
  'financeiro': DollarSign,
  'producao': Factory,
  'estoque': Package,
  'logistica': Truck,
  'fornecedores': ShoppingCart,
  
  // HR
  'rh': UserCheck,
  
  // Marketing
  'marketing': TrendingUp,
  
  // Gestão
  'gestao-interna': Briefcase,
  'planejamento': Target,
  'gestao': FolderKanban,
  
  // Precificação
  'precificacao-madeiras': Calculator,
  'precificacao-moveis': Calculator,
  
  // Parcerias
  'parceiros': Handshake,
  'indicacoes': Gift,
  
  // Sistema
  'dashboard': BarChart3,
  'configuracoes': Settings,
  'sistema': Settings,
  'integracoes': Zap,
  'relatorios': FileText,
  'outros': MoreHorizontal
};

/**
 * Obtém ícone para uma área baseado no ID da área
 */
function getAreaIcon(areaId: string): typeof Circle {
  return AREA_ICONS[areaId] || Circle;
}

export interface DynamicSidebarProps {
  /** Label do grupo de menu */
  groupLabel?: string;
  /** Auto-inicializar módulos */
  autoInit?: boolean;
  /** Mostrar loading state */
  showLoading?: boolean;
  /** Classe CSS adicional */
  className?: string;
}

// Cores e estilos por sistema - Design Premium
const SYSTEM_STYLES: Record<string, {
  icon: typeof Building2;
  color: string;
  bgColor: string;
  hoverBg: string;
  textColor: string;
  borderColor: string;
  gradient: string;
  shadow: string;
  glow: string;
}> = {
  'crm': {
    icon: Users,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-gradient-to-r from-blue-50/60 via-blue-50/40 to-transparent dark:from-blue-950/40 dark:via-blue-950/20 dark:to-transparent',
    hoverBg: 'hover:from-blue-100/80 hover:via-blue-100/60 hover:to-transparent dark:hover:from-blue-900/50 dark:hover:via-blue-900/30 dark:hover:to-transparent',
    textColor: 'text-blue-700 dark:text-blue-300',
    borderColor: 'border-blue-200/60 dark:border-blue-800/40',
    gradient: 'bg-gradient-to-r from-blue-500/10 to-blue-400/10',
    shadow: 'shadow-blue-500/10 dark:shadow-blue-500/20',
    glow: 'shadow-[0_0_12px_rgba(59,130,246,0.15)] dark:shadow-[0_0_12px_rgba(59,130,246,0.25)]'
  },
  'erp': {
    icon: Factory,
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-gradient-to-r from-purple-50/60 via-purple-50/40 to-transparent dark:from-purple-950/40 dark:via-purple-950/20 dark:to-transparent',
    hoverBg: 'hover:from-purple-100/80 hover:via-purple-100/60 hover:to-transparent dark:hover:from-purple-900/50 dark:hover:via-purple-900/30 dark:hover:to-transparent',
    textColor: 'text-purple-700 dark:text-purple-300',
    borderColor: 'border-purple-200/60 dark:border-purple-800/40',
    gradient: 'bg-gradient-to-r from-purple-500/10 to-purple-400/10',
    shadow: 'shadow-purple-500/10 dark:shadow-purple-500/20',
    glow: 'shadow-[0_0_12px_rgba(168,85,247,0.15)] dark:shadow-[0_0_12px_rgba(168,85,247,0.25)]'
  },
  'hr': {
    icon: UserCheck,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-gradient-to-r from-green-50/60 via-green-50/40 to-transparent dark:from-green-950/40 dark:via-green-950/20 dark:to-transparent',
    hoverBg: 'hover:from-green-100/80 hover:via-green-100/60 hover:to-transparent dark:hover:from-green-900/50 dark:hover:via-green-900/30 dark:hover:to-transparent',
    textColor: 'text-green-700 dark:text-green-300',
    borderColor: 'border-green-200/60 dark:border-green-800/40',
    gradient: 'bg-gradient-to-r from-green-500/10 to-green-400/10',
    shadow: 'shadow-green-500/10 dark:shadow-green-500/20',
    glow: 'shadow-[0_0_12px_rgba(34,197,94,0.15)] dark:shadow-[0_0_12px_rgba(34,197,94,0.25)]'
  },
  'marketing': {
    icon: TrendingUp,
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-gradient-to-r from-orange-50/60 via-orange-50/40 to-transparent dark:from-orange-950/40 dark:via-orange-950/20 dark:to-transparent',
    hoverBg: 'hover:from-orange-100/80 hover:via-orange-100/60 hover:to-transparent dark:hover:from-orange-900/50 dark:hover:via-orange-900/30 dark:hover:to-transparent',
    textColor: 'text-orange-700 dark:text-orange-300',
    borderColor: 'border-orange-200/60 dark:border-orange-800/40',
    gradient: 'bg-gradient-to-r from-orange-500/10 to-orange-400/10',
    shadow: 'shadow-orange-500/10 dark:shadow-orange-500/20',
    glow: 'shadow-[0_0_12px_rgba(249,115,22,0.15)] dark:shadow-[0_0_12px_rgba(249,115,22,0.25)]'
  },
  'gestao': {
    icon: Calendar,
    color: 'text-indigo-600 dark:text-indigo-400',
    bgColor: 'bg-gradient-to-r from-indigo-50/60 via-indigo-50/40 to-transparent dark:from-indigo-950/40 dark:via-indigo-950/20 dark:to-transparent',
    hoverBg: 'hover:from-indigo-100/80 hover:via-indigo-100/60 hover:to-transparent dark:hover:from-indigo-900/50 dark:hover:via-indigo-900/30 dark:hover:to-transparent',
    textColor: 'text-indigo-700 dark:text-indigo-300',
    borderColor: 'border-indigo-200/60 dark:border-indigo-800/40',
    gradient: 'bg-gradient-to-r from-indigo-500/10 to-indigo-400/10',
    shadow: 'shadow-indigo-500/10 dark:shadow-indigo-500/20',
    glow: 'shadow-[0_0_12px_rgba(99,102,241,0.15)] dark:shadow-[0_0_12px_rgba(99,102,241,0.25)]'
  },
  'precificacao': {
    icon: Calculator,
    color: 'text-cyan-600 dark:text-cyan-400',
    bgColor: 'bg-gradient-to-r from-cyan-50/60 via-cyan-50/40 to-transparent dark:from-cyan-950/40 dark:via-cyan-950/20 dark:to-transparent',
    hoverBg: 'hover:from-cyan-100/80 hover:via-cyan-100/60 hover:to-transparent dark:hover:from-cyan-900/50 dark:hover:via-cyan-900/30 dark:hover:to-transparent',
    textColor: 'text-cyan-700 dark:text-cyan-300',
    borderColor: 'border-cyan-200/60 dark:border-cyan-800/40',
    gradient: 'bg-gradient-to-r from-cyan-500/10 to-cyan-400/10',
    shadow: 'shadow-cyan-500/10 dark:shadow-cyan-500/20',
    glow: 'shadow-[0_0_12px_rgba(6,182,212,0.15)] dark:shadow-[0_0_12px_rgba(6,182,212,0.25)]'
  },
  'parcerias': {
    icon: Sparkles,
    color: 'text-pink-600 dark:text-pink-400',
    bgColor: 'bg-gradient-to-r from-pink-50/60 via-pink-50/40 to-transparent dark:from-pink-950/40 dark:via-pink-950/20 dark:to-transparent',
    hoverBg: 'hover:from-pink-100/80 hover:via-pink-100/60 hover:to-transparent dark:hover:from-pink-900/50 dark:hover:via-pink-900/30 dark:hover:to-transparent',
    textColor: 'text-pink-700 dark:text-pink-300',
    borderColor: 'border-pink-200/60 dark:border-pink-800/40',
    gradient: 'bg-gradient-to-r from-pink-500/10 to-pink-400/10',
    shadow: 'shadow-pink-500/10 dark:shadow-pink-500/20',
    glow: 'shadow-[0_0_12px_rgba(236,72,153,0.15)] dark:shadow-[0_0_12px_rgba(236,72,153,0.25)]'
  },
  'sistema': {
    icon: Settings,
    color: 'text-slate-600 dark:text-slate-400',
    bgColor: 'bg-gradient-to-r from-slate-50/60 via-slate-50/40 to-transparent dark:from-slate-950/40 dark:via-slate-950/20 dark:to-transparent',
    hoverBg: 'hover:from-slate-100/80 hover:via-slate-100/60 hover:to-transparent dark:hover:from-slate-900/50 dark:hover:via-slate-900/30 dark:hover:to-transparent',
    textColor: 'text-slate-700 dark:text-slate-300',
    borderColor: 'border-slate-200/60 dark:border-slate-800/40',
    gradient: 'bg-gradient-to-r from-slate-500/10 to-slate-400/10',
    shadow: 'shadow-slate-500/10 dark:shadow-slate-500/20',
    glow: 'shadow-[0_0_12px_rgba(100,116,139,0.15)] dark:shadow-[0_0_12px_rgba(100,116,139,0.25)]'
  }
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
  className
}: DynamicSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const groupedMenus = useGroupedModuleMenu();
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
      <Sidebar className={className}>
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
      <Sidebar className={className}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="p-6 text-sm text-muted-foreground text-center">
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
    )}>
      <SidebarContent className="gap-1 py-2">
        {/* Renderizar por Sistema */}
        {groupedMenus.map((systemGroup, systemIndex) => {
          const systemStyle = SYSTEM_STYLES[systemGroup.system] || SYSTEM_STYLES['sistema'];
          const SystemIcon = systemStyle.icon;
          const isSystemExpanded = expandedSystem === systemGroup.system;
          const systemKey = systemGroup.system;
          const totalItems = systemGroup.areas.reduce((sum, area) => sum + area.menuItems.length, 0);

                return (
            <React.Fragment key={systemKey}>
              {/* Separador elegante entre sistemas */}
              {systemIndex > 0 && (
                <div className="relative mx-3 my-2">
                  <Separator className="bg-gradient-to-r from-transparent via-border/50 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="h-px w-12 bg-gradient-to-r from-transparent via-muted-foreground/30 to-transparent" />
                  </div>
                </div>
              )}
              
              <SidebarGroup className="px-2.5">
                <Collapsible
                  open={isSystemExpanded}
                  onOpenChange={(isOpen) => setExpandedSystem(isOpen ? systemKey : null)}
                >
                        <CollapsibleTrigger asChild>
                    <SidebarGroupLabel 
                      className={cn(
                        "cursor-pointer rounded-xl px-4 py-3.5 transition-all duration-300 ease-out",
                        "font-semibold text-sm min-h-[44px]",
                        systemStyle.bgColor,
                        systemStyle.hoverBg,
                        "border border-transparent hover:border-current/30",
                        "group/system relative overflow-hidden",
                        "hover:shadow-md",
                        isSystemExpanded && systemStyle.glow,
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2"
                      )}
                    >
                      {/* Efeito de brilho sutil no hover */}
                      <div className={cn(
                        "absolute inset-0 opacity-0 group-hover/system:opacity-100 transition-opacity duration-300",
                        systemStyle.gradient
                      )} />
                      
                      <div className="relative flex items-center justify-between w-full">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={cn(
                            "p-1.5 rounded-lg transition-all duration-300",
                            systemStyle.gradient,
                            "group-hover/system:scale-110 group-hover/system:rotate-3"
                          )}>
                            <SystemIcon className={cn(
                              "h-4 w-4 transition-all duration-300",
                              systemStyle.color,
                              "group-hover/system:scale-110"
                            )} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className={cn(
                              "font-semibold text-sm block truncate",
                              systemStyle.textColor,
                              "group-hover/system:font-bold"
                            )}>
                              {systemGroup.systemName}
                            </span>
                            {systemGroup.systemDescription && (
                              <span className="text-[10px] text-muted-foreground/70 mt-0.5 block truncate">
                                {systemGroup.systemDescription}
                              </span>
                            )}
                          </div>
                          {totalItems > 0 && (
                            <span className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full",
                              "bg-current/15 text-current/80",
                              "backdrop-blur-sm border border-current/20",
                              "transition-all duration-300",
                              "group-hover/system:scale-110 group-hover/system:bg-current/25"
                            )}>
                              {totalItems}
                            </span>
                          )}
                        </div>
                        <ChevronRight className={cn(
                          "h-4 w-4 ml-2 flex-shrink-0 transition-all duration-300",
                          systemStyle.color,
                          "opacity-50 group-hover/system:opacity-100",
                          isSystemExpanded && "rotate-90 opacity-100 scale-110"
                        )} />
                      </div>
                    </SidebarGroupLabel>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1 data-[state=open]:slide-in-from-top-1 overflow-hidden">
                    <SidebarGroupContent className="mt-1.5 space-y-1 pl-1">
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
                                  <CollapsibleTrigger asChild>
                                    <SidebarMenuButton 
                                      className={cn(
                                        "w-full justify-between px-3 py-3 h-auto rounded-lg min-h-[40px]",
                                        "bg-muted/20 hover:bg-muted/50 dark:bg-muted/10 dark:hover:bg-muted/30",
                                        "border border-transparent hover:border-border/40",
                                        "transition-all duration-300 ease-out",
                                        "group-hover/item:shadow-md group-hover/item:translate-x-0.5",
                                        "backdrop-blur-sm",
                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                      )}
                                    >
                                      <div className="flex items-center gap-3 flex-1 min-w-0">
                                        {Icon && (
                                          <div className="p-1 rounded-md bg-background/50 group-hover/item:bg-primary/10 transition-colors duration-300">
                                            <Icon className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground group-hover/item:text-primary transition-all duration-300 group-hover/item:scale-110" />
                                          </div>
                                        )}
                                        <span className="text-sm font-medium truncate group-hover/item:font-semibold transition-all duration-300">
                                          {menuItem.label}
                                        </span>
                                        {menuItem.badge && (
                                          <span className="ml-auto px-2 py-0.5 text-[10px] font-bold bg-primary/20 text-primary rounded-full flex-shrink-0 border border-primary/30 backdrop-blur-sm">
                                            {menuItem.badge}
                                          </span>
                                        )}
                                      </div>
                                      <ChevronRight className={cn(
                                        "h-3.5 w-3.5 ml-2 flex-shrink-0 transition-all duration-300",
                                        "text-muted-foreground opacity-50 group-hover/item:opacity-100",
                                        "group-data-[state=open]/item:rotate-90 group-data-[state=open]/item:opacity-100 group-data-[state=open]/item:scale-110"
                                      )} />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                                  
                                  <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                    <SidebarMenuSub className="ml-4 mt-2 space-y-1 relative">
                                      {/* Linha indicadora vertical com gradiente */}
                                      <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/40 via-primary/20 to-transparent rounded-full" />
                                      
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
                                                <div className="px-2 py-1 mb-1">
                                                  <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                                                    {groupName === 'modulo' ? 'Módulos' : groupName === 'core' ? 'Sistema' : groupName}
                                                  </span>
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
                                                            className={cn(
                                                              "w-full justify-between px-3 py-2.5 h-auto rounded-md min-h-[38px]",
                                                              "transition-all duration-300 ease-out",
                                                              "bg-muted/15 hover:bg-muted/35 dark:bg-muted/8 dark:hover:bg-muted/18",
                                                              "border border-transparent hover:border-border/25",
                                                              "backdrop-blur-sm",
                                                              isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                              "hover:translate-x-0.5 hover:shadow-sm",
                                                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1"
                                                            )}
                                                            style={{
                                                              animationDelay: `${childIndex * 25}ms`
                                                            }}
                                                          >
                                                            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                                              <div className={cn(
                                                                "p-0.5 rounded transition-all duration-300",
                                                                isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                              )}>
                                                                <ChildIcon className={cn(
                                                                  "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                                                  isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                                  !child.icon && "opacity-50"
                                                                )} />
                                                              </div>
                                                              <span className={cn(
                                                                "text-[10px] truncate flex-1 transition-all duration-300",
                                                                isChildActive && "font-semibold"
                                                              )}>
                                                                {child.label}
                                                              </span>
                                                              {child.badge && (
                                                                <span className={cn(
                                                                  "ml-auto px-1.5 py-0.5 text-[9px] font-bold rounded-full flex-shrink-0",
                                                                  "backdrop-blur-sm border",
                                                                  isChildActive 
                                                                    ? "bg-primary/25 text-primary border-primary/40" 
                                                                    : "bg-primary/12 text-primary/70 border-primary/20"
                                                                )}>
                                                                  {child.badge}
                                                                </span>
                                                              )}
                                                            </div>
                                                            <ChevronRight className={cn(
                                                              "h-3 w-3 ml-2 flex-shrink-0 transition-all duration-300",
                                                              "text-muted-foreground opacity-40 group-hover/subitem:opacity-70",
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
                                                                  asChild
                                                                  isActive={isGrandChildActive}
                                                                  className={cn(
                                                                    "w-full px-3 py-2 h-auto rounded-lg min-h-[32px]",
                                                                    "transition-all duration-300 ease-out",
                                                                    "bg-muted/8 hover:bg-muted/20 dark:bg-muted/3 dark:hover:bg-muted/10",
                                                                    "border border-transparent hover:border-border/30",
                                                                    "backdrop-blur-sm",
                                                                    isGrandChildActive && "bg-primary/15 text-primary font-semibold border-primary/20 shadow-md",
                                                                    "hover:translate-x-1 hover:shadow-md",
                                                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1",
                                                                    "group/subsubitem"
                                                                  )}
                                                                  style={{
                                                                    animationDelay: `${(childIndex * 25) + (grandChildIndex * 20)}ms`
                                                                  }}
                                                                >
                                                                  <Link 
                                                                    to={grandChild.path || '#'} 
                                                                    onClick={() => setOpenMobile(false)}
                                                                    className="flex items-center gap-2.5 w-full"
                                                                  >
                                                                    <div className={cn(
                                                                      "p-1 rounded-md transition-all duration-300",
                                                                      "bg-background/60 dark:bg-background/40",
                                                                      isGrandChildActive 
                                                                        ? "bg-primary/25 shadow-sm" 
                                                                        : "group-hover/subsubitem:bg-primary/15 group-hover/subsubitem:shadow-sm"
                                                                    )}>
                                                                      <GrandChildIcon className={cn(
                                                                        "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                                                        isGrandChildActive 
                                                                          ? "text-primary scale-110" 
                                                                          : "text-muted-foreground/60 group-hover/subsubitem:text-primary/90",
                                                                        !grandChild.icon && "opacity-40"
                                                                      )} />
                                                                    </div>
                                                                    <span className={cn(
                                                                      "text-xs truncate flex-1 transition-all duration-300",
                                                                      "font-medium",
                                                                      isGrandChildActive && "font-semibold text-primary"
                                                                    )}>
                                                                      {grandChild.label}
                                                                    </span>
                                                                    {grandChild.badge && (
                                                                      <span className={cn(
                                                                        "ml-auto px-1.5 py-0.5 text-[9px] font-bold rounded-full flex-shrink-0",
                                                                        "backdrop-blur-sm border",
                                                                        isGrandChildActive 
                                                                          ? "bg-primary/25 text-primary border-primary/40 shadow-sm" 
                                                                          : "bg-primary/10 text-primary/70 border-primary/20 group-hover/subsubitem:bg-primary/15"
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
                                                      <SidebarMenuSubButton 
                                                        asChild
                                                        isActive={isChildActive}
                                                        className={cn(
                                                          "w-full px-3 py-2 h-auto rounded-md min-h-[32px]",
                                                          "transition-all duration-300 ease-out",
                                                          "bg-muted/15 hover:bg-muted/35 dark:bg-muted/8 dark:hover:bg-muted/18",
                                                          "border border-transparent hover:border-border/25",
                                                          "backdrop-blur-sm",
                                                          isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                          "hover:translate-x-0.5 hover:shadow-sm",
                                                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1",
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
                                                          <div className={cn(
                                                            "p-0.5 rounded transition-all duration-300",
                                                            isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                          )}>
                                                            <ChildIcon className={cn(
                                                              "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                                              isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                              !child.icon && "opacity-50"
                                                            )} />
                                                          </div>
                                                          <span className={cn(
                                                            "text-xs truncate flex-1 transition-all duration-300",
                                                            isChildActive && "font-semibold"
                                                          )}>
                                                            {child.label}
                                                          </span>
                                                          {child.badge && (
                                                            <span className={cn(
                                                              "ml-auto px-1.5 py-0.5 text-[9px] font-bold rounded-full flex-shrink-0",
                                                              "backdrop-blur-sm border",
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
                                  isActive={isItemActive}
                                  onClick={() => menuItem.path && handleNavigation(menuItem.path)}
                                  className={cn(
                                    "px-3 py-3 h-auto justify-start rounded-lg min-h-[40px]",
                                    "transition-all duration-300 ease-out",
                                    "border border-transparent",
                                    "backdrop-blur-sm",
                                    isItemActive && "bg-primary/15 text-primary font-semibold shadow-md border-primary/20",
                                    !isItemActive && "bg-muted/20 hover:bg-muted/50 dark:bg-muted/10 dark:hover:bg-muted/30 hover:border-border/40 hover:shadow-sm hover:translate-x-0.5",
                                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                  )}
                                >
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                    {Icon && (
                                      <div className={cn(
                                        "p-1 rounded-md transition-all duration-300",
                                        isItemActive ? "bg-primary/20" : "bg-background/50 group-hover:bg-primary/10"
                                      )}>
                                        <Icon className={cn(
                                          "h-3.5 w-3.5 flex-shrink-0 transition-all duration-300",
                                          isItemActive ? "text-primary scale-110" : "text-muted-foreground group-hover:scale-110"
                                        )} />
                                      </div>
                                    )}
                                    <span className={cn(
                                      "text-sm truncate flex-1 transition-all duration-300",
                                      isItemActive && "font-semibold"
                                    )}>
                                      {menuItem.label}
                                    </span>
                                    {menuItem.badge && (
                                      <span className={cn(
                                        "ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full flex-shrink-0",
                                        "backdrop-blur-sm border",
                                        isItemActive 
                                          ? "bg-primary/25 text-primary border-primary/40" 
                                          : "bg-primary/15 text-primary/70 border-primary/20"
                                      )}>
                                        {menuItem.badge}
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
                                <div className={cn(
                                  "px-3 py-2.5 text-xs font-semibold cursor-pointer rounded-lg transition-all duration-300",
                                  "text-muted-foreground hover:text-foreground min-h-[40px]",
                                  "bg-muted/30 hover:bg-muted/60 dark:bg-muted/20 dark:hover:bg-muted/40",
                                  "border border-transparent hover:border-border/50",
                                  "flex items-center gap-2.5 group/area",
                                  "backdrop-blur-sm",
                                  "hover:shadow-sm hover:translate-x-1",
                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                )}>
                                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                    {(() => {
                                      const AreaIcon = getAreaIcon(area.area);
                                      return (
                                        <div className="p-0.5 rounded bg-muted/30 group-hover/area:bg-primary/10 transition-all duration-300">
                                          <AreaIcon className={cn(
                                            "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                            "text-muted-foreground group-hover/area:text-primary/80",
                                            isAreaExpanded && "text-primary scale-110"
                                          )} />
                                        </div>
                                      );
                                    })()}
                                    <span className="truncate flex-1">{area.areaName}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {area.menuItems.length > 0 && (
                                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary/70 font-bold">
                                        {area.menuItems.length}
                                      </span>
                                    )}
                                    <ChevronRight className={cn(
                                      "h-3 w-3 transition-all duration-300 flex-shrink-0",
                                      "opacity-40 group-hover/area:opacity-100",
                                      isAreaExpanded && "rotate-90 opacity-100 scale-110"
                                    )} />
                                  </div>
                                </div>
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
                                                className={cn(
                                                  "w-full justify-between px-3 py-2.5 h-auto rounded-lg",
                                                  "bg-muted/20 hover:bg-muted/50 dark:bg-muted/10 dark:hover:bg-muted/30",
                                                  "border border-transparent hover:border-border/40",
                                                  "transition-all duration-300 ease-out",
                                                  "group-hover/item:shadow-md group-hover/item:translate-x-0.5",
                                                  "backdrop-blur-sm",
                                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                                )}
                                              >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                  {Icon && (
                                                    <div className="p-1 rounded-md bg-background/50 group-hover/item:bg-primary/10 transition-colors duration-300">
                                                      <Icon className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground group-hover/item:text-primary transition-all duration-300 group-hover/item:scale-110" />
                                                    </div>
                                                  )}
                                                  <span className="text-sm font-medium truncate group-hover/item:font-semibold transition-all duration-300">
                                                    {menuItem.label}
                                                  </span>
                                                  {menuItem.badge && (
                                                    <span className="ml-auto px-2 py-0.5 text-[10px] font-bold bg-primary/20 text-primary rounded-full flex-shrink-0 border border-primary/30 backdrop-blur-sm">
                                                      {menuItem.badge}
                                                    </span>
                                                  )}
                                                </div>
                                                <ChevronRight className={cn(
                                                  "h-3.5 w-3.5 ml-2 flex-shrink-0 transition-all duration-300",
                                                  "text-muted-foreground opacity-50 group-hover/item:opacity-100",
                                                  "group-data-[state=open]/item:rotate-90 group-data-[state=open]/item:opacity-100 group-data-[state=open]/item:scale-110"
                                                )} />
                                              </SidebarMenuButton>
                                            </CollapsibleTrigger>
                                            
                                            <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                              <SidebarMenuSub className="ml-4 mt-2 space-y-1 relative">
                                                {/* Linha indicadora vertical com gradiente */}
                                                <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/40 via-primary/20 to-transparent rounded-full" />
                                                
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
                                                          <div className="px-2 py-1 mb-1">
                                                            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                                                              {groupName === 'modulo' ? 'Módulos' : groupName === 'core' ? 'Sistema' : groupName}
                                                            </span>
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
                                              "absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full transition-all duration-300",
                                              isChildActive
                                                ? "bg-primary scale-125 shadow-[0_0_6px_hsl(var(--primary)/0.5)]" 
                                                : "bg-muted-foreground/30 group-hover/subitem:bg-primary/50 group-hover/subitem:scale-110"
                                            )} />
                                            
                                            {hasGrandChildren ? (
                                              // Sub-submenu (children de children)
                                              <Collapsible className="group/subitem w-full">
                                                <CollapsibleTrigger asChild>
                                                  <SidebarMenuSubButton 
                                                    className={cn(
                                                      "w-full justify-between px-3 py-2.5 h-auto rounded-md min-h-[38px]",
                                                      "transition-all duration-300 ease-out",
                                                      "bg-muted/15 hover:bg-muted/35 dark:bg-muted/8 dark:hover:bg-muted/18",
                                                      "border border-transparent hover:border-border/25",
                                                      "backdrop-blur-sm",
                                                      isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                      "hover:translate-x-0.5 hover:shadow-sm",
                                                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1"
                                                    )}
                                                    style={{
                                                      animationDelay: `${childIndex * 25}ms`
                                                    }}
                                                  >
                                                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                                      <div className={cn(
                                                        "p-0.5 rounded transition-all duration-300",
                                                        isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                      )}>
                                                        <ChildIcon className={cn(
                                                          "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                                          isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                          !child.icon && "opacity-50"
                                                        )} />
                                                      </div>
                                                      <span className={cn(
                                                        "text-[10px] truncate flex-1 transition-all duration-300",
                                                        isChildActive && "font-semibold"
                                                      )}>
                                                        {child.label}
                                                      </span>
                                                      {child.badge && (
                                                        <span className={cn(
                                                          "ml-auto px-1.5 py-0.5 text-[9px] font-bold rounded-full flex-shrink-0",
                                                          "backdrop-blur-sm border",
                                                          isChildActive 
                                                            ? "bg-primary/25 text-primary border-primary/40" 
                                                            : "bg-primary/12 text-primary/70 border-primary/20"
                                                        )}>
                                                          {child.badge}
                                                        </span>
                                                      )}
                                                    </div>
                                                    <ChevronRight className={cn(
                                                      "h-3 w-3 ml-2 flex-shrink-0 transition-all duration-300",
                                                      "text-muted-foreground opacity-40 group-hover/subitem:opacity-70",
                                                      "group-data-[state=open]/subitem:rotate-90 group-data-[state=open]/subitem:opacity-100"
                                                    )} />
                                                  </SidebarMenuSubButton>
                                                </CollapsibleTrigger>
                                                
                                                <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 overflow-hidden">
                                                  <div className="ml-4 mt-1 space-y-0.5 pl-3 relative">
                                                    {/* Linha indicadora para sub-submenu */}
                                                    <div className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-primary/20 via-primary/10 to-transparent" />
                                                    
                                                    {child.children!.map((grandChild, grandChildIndex) => {
                                                      const GrandChildIcon = grandChild.icon || Circle; // Ícone padrão se não houver
                                                      const isGrandChildActive = grandChild.path ? isActive(grandChild.path) : false;
                                                      
                                                      return (
                                                        <div key={grandChild.id} className="relative pl-3">
                                                          {/* Indicador menor para sub-submenu */}
                                                          <div className={cn(
                                                            "absolute left-0 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full transition-all duration-300",
                                                            isGrandChildActive 
                                                              ? "bg-primary/80 scale-125" 
                                                              : "bg-muted-foreground/20 group-hover/subsubitem:bg-primary/40"
                                                          )} />
                                                          
                                                          <SidebarMenuSubButton 
                                                            asChild
                                                            isActive={isGrandChildActive}
                                                            className={cn(
                                                              "w-full px-2.5 py-2 h-auto rounded-md min-h-[34px]",
                                                              "transition-all duration-300 ease-out",
                                                              "bg-muted/10 hover:bg-muted/25 dark:bg-muted/5 dark:hover:bg-muted/12",
                                                              "border border-transparent hover:border-border/20",
                                                              "backdrop-blur-sm",
                                                              isGrandChildActive && "bg-primary/10 text-primary font-semibold border-primary/12 shadow-sm",
                                                              "hover:translate-x-0.5 hover:shadow-sm",
                                                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-1",
                                                              "group/subsubitem"
                                                            )}
                                                            style={{
                                                              animationDelay: `${(childIndex * 25) + (grandChildIndex * 15)}ms`
                                                            }}
                                                          >
                                                            <Link 
                                                              to={grandChild.path || '#'} 
                                                              onClick={() => setOpenMobile(false)}
                                                              className="flex items-center gap-2 w-full"
                                                            >
                                                              <div className={cn(
                                                                "p-0.5 rounded transition-all duration-300",
                                                                isGrandChildActive ? "bg-primary/20" : "bg-muted/20 group-hover/subsubitem:bg-primary/10"
                                                              )}>
                                                                <GrandChildIcon className={cn(
                                                                  "h-2.5 w-2.5 flex-shrink-0 transition-all duration-300",
                                                                  isGrandChildActive ? "text-primary" : "text-muted-foreground/70 group-hover/subsubitem:text-primary/70",
                                                                  !grandChild.icon && "opacity-50"
                                                                )} />
                                                              </div>
                                                              <span className={cn(
                                                                "text-[10px] truncate flex-1 transition-all duration-300",
                                                                isGrandChildActive && "font-semibold"
                                                              )}>
                                                                {grandChild.label}
                                                              </span>
                                                              {grandChild.badge && (
                                                                <span className={cn(
                                                                  "ml-auto px-1 py-0.5 text-[8px] font-bold rounded-full flex-shrink-0",
                                                                  "backdrop-blur-sm border",
                                                                  isGrandChildActive 
                                                                    ? "bg-primary/20 text-primary border-primary/30" 
                                                                    : "bg-primary/10 text-primary/60 border-primary/15"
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
                                                  "w-full px-3 py-2.5 h-auto rounded-md min-h-[38px]",
                                                  "transition-all duration-300 ease-out",
                                                  "bg-muted/15 hover:bg-muted/35 dark:bg-muted/8 dark:hover:bg-muted/18",
                                                  "border border-transparent hover:border-border/25",
                                                  "backdrop-blur-sm",
                                                  isChildActive && "bg-primary/12 text-primary font-semibold border-primary/15 shadow-sm",
                                                  "hover:translate-x-0.5 hover:shadow-sm",
                                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-1",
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
                                                  <div className={cn(
                                                    "p-0.5 rounded transition-all duration-300",
                                                    isChildActive ? "bg-primary/25" : "bg-muted/25 group-hover/subitem:bg-primary/15"
                                                  )}>
                                                    <ChildIcon className={cn(
                                                      "h-3 w-3 flex-shrink-0 transition-all duration-300",
                                                      isChildActive ? "text-primary scale-110" : "text-muted-foreground group-hover/subitem:text-primary/80",
                                                      !child.icon && "opacity-50"
                                                    )} />
                                                  </div>
                                                  <span className={cn(
                                                    "text-[10px] truncate flex-1 transition-all duration-300",
                                                    isChildActive && "font-semibold"
                                                  )}>
                                                    {child.label}
                                                  </span>
                                                  {child.badge && (
                                                    <span className={cn(
                                                      "ml-auto px-1.5 py-0.5 text-[9px] font-bold rounded-full flex-shrink-0",
                                                      "backdrop-blur-sm border",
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
                                            isActive={isItemActive}
                                            onClick={() => menuItem.path && handleNavigation(menuItem.path)}
                                            className={cn(
                                              "px-3 py-3 h-auto justify-start rounded-lg min-h-[40px]",
                                              "transition-all duration-300 ease-out",
                                              "border border-transparent",
                                              "backdrop-blur-sm",
                                              isItemActive && "bg-primary/15 text-primary font-semibold shadow-md border-primary/20",
                                              !isItemActive && "bg-muted/20 hover:bg-muted/50 dark:bg-muted/10 dark:hover:bg-muted/30 hover:border-border/40 hover:shadow-sm hover:translate-x-0.5",
                                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-1"
                                            )}
                                          >
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                              {Icon && (
                                                <div className={cn(
                                                  "p-1 rounded-md transition-all duration-300",
                                                  isItemActive ? "bg-primary/20" : "bg-background/50 group-hover:bg-primary/10"
                                                )}>
                                                  <Icon className={cn(
                                                    "h-3.5 w-3.5 flex-shrink-0 transition-all duration-300",
                                                    isItemActive ? "text-primary scale-110" : "text-muted-foreground group-hover:scale-110"
                                                  )} />
                                                </div>
                                              )}
                                              <span className={cn(
                                                "text-sm truncate flex-1 transition-all duration-300",
                                                isItemActive && "font-semibold"
                                              )}>
                                                {menuItem.label}
                                              </span>
                                              {menuItem.badge && (
                                                <span className={cn(
                                                  "ml-auto px-2 py-0.5 text-[10px] font-bold rounded-full flex-shrink-0",
                                                  "backdrop-blur-sm border",
                                                  isItemActive 
                                                    ? "bg-primary/25 text-primary border-primary/40" 
                                                    : "bg-primary/15 text-primary/70 border-primary/20"
                                                )}>
                                                  {menuItem.badge}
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



