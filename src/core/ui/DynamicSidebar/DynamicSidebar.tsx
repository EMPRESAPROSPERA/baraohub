/**
 * Dynamic Sidebar - 100% Gen�rico e Port�vel
 * 
 * Sidebar completamente din�mico que carrega itens de menu automaticamente
 * dos m�dulos registrados. Zero hardcoding, 100% reutiliz�vel.
 */

import React, { useEffect } from 'react';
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
  SidebarMenuSubItem,
  useSidebar,
} from '@/core/ui/library/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/core/ui/library/collapsible';
import { ChevronRight, Loader2 } from 'lucide-react';
import { useModuleMenu } from '@/core/systems/module-loader';
import { initializeApp } from '@/core/systems/bootstrap';

export interface DynamicSidebarProps {
  /** Label do grupo de menu */
  groupLabel?: string;
  /** Auto-inicializar m�dulos */
  autoInit?: boolean;
  /** Mostrar loading state */
  showLoading?: boolean;
  /** Classe CSS adicional */
  className?: string;
}

/**
 * Sidebar 100% Din�mico
 * 
 * Carrega automaticamente os itens de menu de todos os m�dulos registrados.
 * N�o precisa de configura��o manual.
 * 
 * @example
 * ```tsx
 * // Uso b�sico
 * <DynamicSidebar />
 * 
 * // Com customiza��o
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
  const { menuItems, isLoading } = useModuleMenu();
  const { setOpenMobile } = useSidebar();

  console.log('[DynamicSidebar] 🎯 Renderizando:', {
    autoInit,
    isLoading,
    menuItemsCount: menuItems?.length || 0,
    groupLabel
  });

  // Auto-inicializar se solicitado
  useEffect(() => {
    console.log('[DynamicSidebar] 🚀 useEffect autoInit:', { autoInit });
    if (autoInit) {
      initializeApp();
    }
  }, [autoInit]);

  // Fun��o para verificar se rota est� ativa
  const isActive = (path: string) => location.pathname === path;
  
  // Fun��o para navegar e fechar sidebar em mobile
  const handleNavigation = (path: string) => {
    navigate(path);
    setOpenMobile(false);
  };

  // Loading state
  if (isLoading && showLoading) {
    return (
      <Sidebar className={className}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Carregando...</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground dark:text-muted-foreground/70" />
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  // Sem items
  if (!menuItems || menuItems.length === 0) {
    return (
      <Sidebar className={className}>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
            <SidebarGroupContent>
              <div className="p-4 text-sm text-muted-foreground">
                Nenhum m�dulo registrado
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar className={className}>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const Icon = item.icon;
                const hasChildren = item.children && item.children.length > 0;

                return (
                  <SidebarMenuItem key={item.id}>
                    {hasChildren ? (
                      // Item com submenu
                      <Collapsible className="group">
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton className="w-full">
                            {Icon && <Icon className="h-4 w-4" />}
                            <span>{item.label}</span>
                            {item.badge && (
                              <span className="ml-auto mr-2 px-2 py-0.5 text-[10px] bg-primary/15 text-primary dark:text-primary font-medium rounded-full">
                                {item.badge}
                              </span>
                            )}
                            <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-90" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <SidebarMenuSub>
                            {item.children!.map((child, index) => {
                              const ChildIcon = child.icon;
                              const prevChild = index > 0 ? item.children![index - 1] : null;
                              const showSeparator = child.group && prevChild?.group && child.group !== prevChild.group;
                              
                              return (
                                <React.Fragment key={child.id}>
                                  {/* Separador quando o grupo muda */}
                                  {showSeparator && (
                                    <div className="my-2 mx-2 border-t border-border/50" />
                                  )}
                                  
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton 
                                      asChild
                                      isActive={child.path ? isActive(child.path) : false}
                                    >
                                      <Link to={child.path || '#'} onClick={() => setOpenMobile(false)}>
                                        {ChildIcon && <ChildIcon className="h-4 w-4 mr-2" />}
                                        {child.label}
                                        {child.badge && (
                                          <span className="ml-auto px-2 py-0.5 text-[10px] bg-primary/15 text-primary dark:text-primary font-medium rounded-full">
                                            {child.badge}
                                          </span>
                                        )}
                                      </Link>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                </React.Fragment>
                              );
                            })}
                          </SidebarMenuSub>
                        </CollapsibleContent>
                      </Collapsible>
                    ) : (
                      // Item simples
                      <SidebarMenuButton 
                        isActive={item.path ? isActive(item.path) : false}
                        onClick={() => item.path && handleNavigation(item.path)}
                      >
                        {Icon && <Icon className="h-4 w-4" />}
                        <span>{item.label}</span>
                        {item.badge && (
                          <span className="ml-auto px-2 py-0.5 text-[10px] bg-primary/15 text-primary dark:text-primary font-medium rounded-full">
                            {item.badge}
                          </span>
                        )}
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

export default DynamicSidebar;



