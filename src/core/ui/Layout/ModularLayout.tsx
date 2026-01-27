/**
 * Modular Layout - 100% Genérico e Portável
 * 
 * Layout completo que usa DynamicSidebar e pode ser usado em qualquer projeto.
 * Totalmente configurável e reutilizável.
 */

import React, { ReactNode, useState } from 'react';
import { Sidebar, SidebarContent, SidebarProvider } from "@/core/ui/library/sidebar";
import { DynamicSidebar } from '../DynamicSidebar';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useSidebarPreference } from "@/core/hooks/useSidebarPreference";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { 
  LayoutHeader, 
  NotificationsDialog,
  SearchDialog
} from './components';

export interface ModularLayoutProps {
  /** Conteúdo principal */
  children: ReactNode;
  /** Usar sidebar dinâmico (default: true) */
  useDynamicSidebar?: boolean;
  /** Componente de sidebar customizado */
  sidebarComponent?: ReactNode;
  /** Label do sidebar (default: 'Menu Principal') */
  sidebarLabel?: string;
  /** Classe CSS do container principal */
  className?: string;
  /** Classe CSS do conteúdo */
  contentClassName?: string;
  /** Mostrar header (default: true) */
  showHeader?: boolean;
  /** Componente de header customizado */
  headerComponent?: ReactNode;
  /** Custom Title to display in Header (next to Brand) */
  headerCustomTitle?: ReactNode;
  /** Callback for back button in header */
  onBack?: () => void;
  /** Center the custom title in the header */
  headerCenterTitle?: boolean;
}

/**
 * Layout Modular Genérico
 * 
 * Layout completo com sidebar dinâmico e área de conteúdo.
 * Pode ser usado como está ou customizado conforme necessário.
 * 
 * @example
 * ```tsx
 * // Uso básico com sidebar dinâmico
 * <ModularLayout>
 *   <YourContent />
 * </ModularLayout>
 * 
 * // Com sidebar customizado
 * <ModularLayout sidebarComponent={<CustomSidebar />}>
 *   <YourContent />
 * </ModularLayout>
 * 
 * // Sem sidebar
 * <ModularLayout useDynamicSidebar={false}>
 *   <YourContent />
 * </ModularLayout>
 * ```
 */
export function ModularLayout({
  children,
  useDynamicSidebar = true,
  sidebarComponent,
  sidebarLabel,
  className,
  contentClassName,
  showHeader = true,
  headerComponent,
  headerCustomTitle,
  onBack,
  headerCenterTitle
}: ModularLayoutProps) {
  const { signOut, user } = useAuth();
  const { isAdmin, companies, setCompanyId, data: companyScope } = useCompanyScope();
  const { isSidebarVisible } = useSidebarPreference();
  const isSuperAdmin = useIsSuperAdmin();
  
  // Estados dos dialogs
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);

  // Handlers
  const handleLogout = async () => {
    await signOut();
  };

  const handleNotificationClick = () => {
    setUnreadNotifications(prev => Math.max(0, prev - 1));
  };

  const handleMarkAllAsRead = () => {
    setUnreadNotifications(0);
  };

  return (
    <SidebarProvider>
      <div className={`h-screen flex w-full mp-premium-bg overflow-hidden ${className || ''}`}>
        {/* Sidebar - apenas se habilitado, visível (preferência) e usuário for super admin */}
        {/* Sidebar - apenas se habilitado, visível (preferência) e usuário for super admin */}
        {isSuperAdmin && isSidebarVisible && (useDynamicSidebar || sidebarComponent) && (
          useDynamicSidebar ? (
            <DynamicSidebar 
              groupLabel={sidebarLabel || 'Menu Principal'}
              autoInit={true}
              collapsible="icon"
              className="border-r"
            />
          ) : (
            <Sidebar collapsible="icon" className="border-r">
              <SidebarContent>
                {sidebarComponent}
              </SidebarContent>
            </Sidebar>
          )
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Header - Fixo no topo */}
          {showHeader && (
            <div className="flex-shrink-0">
              {headerComponent || (
                <LayoutHeader
                  userEmail={user?.email}
                  isAdmin={isAdmin}
                  companies={companies}
                  currentCompanyId={companyScope?.companyId}
                  unreadNotifications={unreadNotifications}
                  onCompanyChange={setCompanyId}
                  onSearchClick={() => setSearchOpen(true)}
                  onNotificationsClick={() => setNotificationsOpen(true)}
                  onLogout={handleLogout}
                  customTitle={headerCustomTitle}
                  onBack={onBack}
                  centerTitle={headerCenterTitle}
                />
              )}
            </div>
          )}

          {/* Main Content - Scrollável */}
          <main 
            className={`flex-1 flex flex-col overflow-y-auto overflow-x-hidden min-h-0 ${!companyScope?.companyId ? 'theme-neutral' : ''} ${contentClassName || ''}`}
            role="main"
            aria-label="Conteúdo principal"
          >
            <div className="animate-fade-in flex-1 flex flex-col min-h-0">
              {children}
            </div>
          </main>
        </div>

        {/* Dialogs */}
        <SearchDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
        />

        <NotificationsDialog
          open={notificationsOpen}
          onOpenChange={setNotificationsOpen}
          unreadCount={unreadNotifications}
          onMarkAllAsRead={handleMarkAllAsRead}
          onNotificationClick={handleNotificationClick}
        />
      </div>
    </SidebarProvider>
  );
}

export default ModularLayout;



