// @ts-nocheck
/**
 * Layout Header
 * 
 * Header principal do ModularLayout com brand, company selector e ações do usuário
 * Usa cores neutras quando a rota atual é global
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/core/ui/library/button";
import { ArrowLeft, Bell, LogOut, Search, Settings } from 'lucide-react';
import { ThemeToggle } from '@/core/ui/components/ThemeToggle';
import { SidebarTrigger } from "@/core/ui/library/sidebar";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { CompanySelector } from './CompanySelector';
import { NotificationBadge } from './NotificationBadge';
import { useSidebarPreference } from '@/core/hooks/useSidebarPreference';
import { useRouteScope } from '@/core/hooks/useRouteScope';
import baraoHubLogo from '@/assets/logo-barao-hub.png';

interface LayoutHeaderProps {
  userEmail?: string;
  isAdmin: boolean;
  companies: unknown[];
  currentCompanyId?: string;
  unreadNotifications?: number;
  onCompanyChange: (companyId: string) => void;
  onSearchClick: () => void;
  onNotificationsClick: () => void;
  onLogout: () => void;
  onBack?: () => void;
  centerTitle?: boolean;
  customTitle?: React.ReactNode;
}

export function LayoutHeader({
  userEmail,
  isAdmin,
  companies,
  currentCompanyId,
  unreadNotifications = 0,
  onCompanyChange,
  onSearchClick,
  onNotificationsClick,
  onLogout,
  customTitle,
  onBack,
  centerTitle
}: LayoutHeaderProps) {
  // Hooks devem ser chamados no top level (Rules of Hooks)
  const isSuperAdmin = useIsSuperAdmin();
  const { isSidebarVisible } = useSidebarPreference();
  const { isGlobal } = useRouteScope();
  
  // Se usuário tem apenas 1 empresa, mostrar nome dela. Caso contrário, mostrar "Barão Hub"
  const currentCompany = companies.find(c => c.id === currentCompanyId);
  const displayTitle = companies.length === 1 && currentCompany 
    ? currentCompany.name 
    : 'Barão Hub';

  // Classes para o header: cores neutras se for global, cores primárias se for por empresa
  const headerBgClass = isGlobal
    ? "bg-background border-border/30"
    : "bg-gradient-to-r from-primary/5 via-primary/3 to-primary/5 border-border/40";

  return (
    <header className={`h-14 md:h-[72px] flex items-center border-b ${headerBgClass} backdrop-blur-sm mx-4 mt-2 md:mt-3 mb-2 px-3 md:px-8 rounded-xl md:rounded-2xl shadow-lg z-30 relative`}>
      <div className="flex h-full w-full items-center justify-between gap-2 md:gap-6 min-w-0">
        
        {/* LEFT: Brand & Back Button */}
        <div className="flex items-center gap-2 md:gap-4 flex-shrink-0 min-w-0">
            {/* Back Button - First Item if present */}
            {onBack && (
              <Button
                variant="ghost" 
                size="icon"
                onClick={onBack}
                className="mr-1 md:mr-2 h-8 w-8 md:h-10 md:w-10 hover:bg-muted/50 rounded-full"
              >
                  <ArrowLeft className="h-5 w-5" />
              </Button>
            )}

            {isSuperAdmin && isSidebarVisible && (
              <SidebarTrigger 
                className={`p-1.5 md:p-2.5 rounded-lg transition-all flex-shrink-0 ${
                  isGlobal
                    ? "text-foreground hover:bg-muted hover:text-foreground"
                    : "text-foreground hover:text-white hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:shadow-md hover:scale-105"
                }`}
                aria-label="Alternar menu lateral"
              />
            )}
            
            <Link to="/dashboard" className="flex items-center gap-2 md:gap-3 hover:opacity-80 transition-opacity cursor-pointer group">
              <img 
                src={baraoHubLogo} 
                alt="Barão Hub" 
                className="w-8 h-8 md:w-12 md:h-12 object-contain flex-shrink-0 group-hover:scale-105 transition-transform" 
              />
              <h1 className={`text-base md:text-2xl font-bold truncate max-w-[140px] sm:max-w-[200px] lg:max-w-none ${
                isGlobal
                  ? "text-foreground"
                  : "bg-gradient-brand bg-clip-text text-transparent"
              }`}>
                {displayTitle}
              </h1>
            </Link>

            {/* Custom Title (If NOT centered) */}
            {customTitle && !centerTitle && (
              <>
                <div className="h-8 w-px bg-border/50 hidden md:block" />
                <div className="hidden md:block">
                  {customTitle}
                </div>
              </>
            )}
        </div>

        {/* CENTER: Custom Title (If centered) - Absolute Positioning */}
        {customTitle && centerTitle && (
           <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 hidden md:flex items-center justify-center">
               {customTitle}
           </div>
        )}

        {/* CENTER: Company Selector - Push Right */}
        {isAdmin && companies.length > 0 && (
          <div className="flex-1 min-w-0 hidden sm:flex justify-end pr-4">
            <CompanySelector
              companies={companies}
              currentCompanyId={currentCompanyId}
              onCompanyChange={onCompanyChange}
              isSidebarVisible={isSidebarVisible}
            />
          </div>
        )}

        {/* RIGHT: Actions & User */}
        <div className="flex items-center gap-1 md:gap-3 flex-shrink-0 min-w-0">
          
          {/* Action Buttons Group - Apenas ícones essenciais em mobile */}
          <div className="flex items-center gap-0.5 md:gap-1.5">
            {/* Search - Oculto em mobile muito pequeno */}
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-8 w-8 md:h-10 md:w-10 p-0 transition-all flex-shrink-0 hidden min-[400px]:flex ${
                isGlobal
                  ? "hover:bg-muted hover:text-foreground"
                  : "hover:bg-primary/10 hover:text-primary hover:scale-105"
              }`}
              onClick={onSearchClick}
            >
              <Search className="w-4 h-4 md:w-5 md:h-5" />
            </Button>

            {/* Notifications */}
            <Button 
              variant="ghost" 
              size="sm" 
              className={`h-8 w-8 md:h-10 md:w-10 p-0 relative transition-all !overflow-visible flex-shrink-0 ${
                isGlobal
                  ? "hover:bg-muted hover:text-foreground"
                  : "hover:bg-primary/10 hover:text-primary hover:scale-105"
              }`}
              onClick={onNotificationsClick}
            >
              <Bell className="w-4 h-4 md:w-5 md:h-5" />
              <NotificationBadge count={unreadNotifications} />
            </Button>

            {/* Settings - Oculto em mobile muito pequeno */}
            <Link to="/configuracoes">
              <Button 
                variant="ghost" 
                size="sm" 
                className={`h-8 w-8 md:h-10 md:w-10 p-0 transition-all flex-shrink-0 hidden min-[400px]:flex ${
                  isGlobal
                    ? "hover:bg-muted hover:text-foreground"
                    : "hover:bg-primary/10 hover:text-primary hover:scale-105"
                }`}
              >
                <Settings className="w-4 h-4 md:w-5 md:h-5" />
              </Button>
            </Link>
          </div>

          {/* User Section - Desktop */}
          <div className="hidden md:flex items-center gap-3 border-l border-border/30 dark:border-border/20 pl-4 ml-2 flex-shrink-0 min-w-0">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {userEmail && (
              <div className="flex flex-col items-end min-w-0 max-w-[150px] lg:max-w-[180px]">
                <span className="text-sm font-medium text-foreground dark:text-foreground/90 truncate w-full">
                  {userEmail.split('@')[0]}
                </span>
                <span className="text-xs text-muted-foreground dark:text-muted-foreground/70 truncate w-full">
                  {userEmail.split('@')[1]}
                </span>
              </div>
            )}
            
            <Button
              onClick={onLogout}
              variant="ghost"
              size="sm"
              className="h-9 w-9 md:h-10 md:w-10 p-0 hover:bg-destructive/10 hover:text-destructive transition-all hover:scale-105 flex-shrink-0"
              title="Sair"
            >
              <LogOut className="w-4 h-4 md:w-5 md:h-5" />
            </Button>
          </div>

          {/* Mobile: Theme Toggle e Logout apenas */}
          <div className="flex md:hidden items-center gap-1 border-l border-border/30 dark:border-border/20 pl-2 ml-1 flex-shrink-0">
            <ThemeToggle />
            <Button
              onClick={onLogout}
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive transition-all hover:scale-105 flex-shrink-0"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>

      </div>
    </header>
  );
}








