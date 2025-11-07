/**
 * Layout Header
 * 
 * Header principal do ModularLayout com brand, company selector e ações do usuário
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/core/ui/library/button";
import { Search, Bell, Settings, LogOut } from 'lucide-react';
import { ThemeToggle } from '@/core/ui/components/ThemeToggle';
import { SidebarTrigger } from "@/core/ui/library/sidebar";
import { useSidebarPreference } from "@/core/hooks/useSidebarPreference";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { CompanySelector } from './CompanySelector';
import { NotificationBadge } from './NotificationBadge';
import grupoBaraoLogo from '@/assets/grupo-barao-logo.png';

interface LayoutHeaderProps {
  userEmail?: string;
  isAdmin: boolean;
  companies: any[];
  currentCompanyId?: string;
  unreadNotifications?: number;
  onCompanyChange: (companyId: string) => void;
  onSearchClick: () => void;
  onNotificationsClick: () => void;
  onLogout: () => void;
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
  onLogout
}: LayoutHeaderProps) {
  const { isSidebarVisible } = useSidebarPreference();
  const isSuperAdmin = useIsSuperAdmin();
  
  // Se usuário tem apenas 1 empresa, mostrar nome dela. Caso contrário, mostrar "Barão Hub"
  const currentCompany = companies.find(c => c.id === currentCompanyId);
  const displayTitle = companies.length === 1 && currentCompany 
    ? currentCompany.name 
    : 'Barão Hub';

  return (
    <header className="h-12 md:h-16 flex items-center border-b border-border/40 bg-gradient-to-r from-primary/5 via-primary/3 to-primary/5 backdrop-blur-sm mx-2 md:mx-4 mt-1 md:mt-2 mb-1 md:mb-2 px-2 md:px-6 rounded-xl md:rounded-2xl shadow-lg z-30">
      <div className="flex h-full w-full items-center justify-between gap-1 md:gap-4 min-w-0">
        
        {/* LEFT: Brand */}
        <div className="flex items-center space-x-1 md:space-x-3 flex-shrink-0 min-w-0">
          {isSuperAdmin && isSidebarVisible && (
            <SidebarTrigger 
              className="p-1 md:p-2 rounded-lg transition-all text-foreground hover:text-white hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:shadow-md hover:scale-105 flex-shrink-0"
              aria-label="Alternar menu lateral"
            />
          )}
          <img 
            src={grupoBaraoLogo} 
            alt="Grupo Barão" 
            className="w-5 h-5 md:w-8 md:h-8 logo-glow rounded-lg flex-shrink-0" 
          />
          <h1 className="text-sm md:text-xl font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent truncate max-w-[120px] sm:max-w-none">
            {displayTitle}
          </h1>
        </div>

        {/* CENTER: Company Selector - Oculto em telas muito pequenas */}
        {isAdmin && companies.length > 0 && (
          <div className="flex-1 flex justify-center min-w-0 hidden sm:flex">
            <CompanySelector
              companies={companies}
              currentCompanyId={currentCompanyId}
              onCompanyChange={onCompanyChange}
            />
          </div>
        )}

        {/* RIGHT: Actions & User */}
        <div className="flex items-center gap-0.5 md:gap-2 flex-shrink-0 min-w-0">
          
          {/* Action Buttons Group - Apenas ícones essenciais em mobile */}
          <div className="flex items-center gap-0 md:gap-1">
            {/* Search - Oculto em mobile muito pequeno */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 w-7 md:h-9 md:w-9 p-0 hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 flex-shrink-0 hidden min-[375px]:flex"
              onClick={onSearchClick}
            >
              <Search className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </Button>

            {/* Notifications */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 w-7 md:h-9 md:w-9 p-0 relative hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 !overflow-visible flex-shrink-0" 
              onClick={onNotificationsClick}
            >
              <Bell className="w-3.5 h-3.5 md:w-4 md:h-4" />
              <NotificationBadge count={unreadNotifications} />
            </Button>

            {/* Settings - Oculto em mobile muito pequeno */}
            <Link to="/configuracoes">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-7 w-7 md:h-9 md:w-9 p-0 hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 flex-shrink-0 hidden min-[375px]:flex"
              >
                <Settings className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </Button>
            </Link>
          </div>

          {/* User Section - Desktop */}
          <div className="hidden md:flex items-center gap-2 border-l border-border/30 dark:border-border/20 pl-3 ml-1 flex-shrink-0 min-w-0">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {userEmail && (
              <div className="flex flex-col items-end min-w-0">
                <span className="text-xs font-medium text-foreground dark:text-foreground/90 truncate max-w-[120px]">
                  {userEmail.split('@')[0]}
                </span>
                <span className="text-[10px] text-muted-foreground dark:text-muted-foreground/70 truncate max-w-[120px]">
                  {userEmail.split('@')[1]}
                </span>
              </div>
            )}
            
            <Button
              onClick={onLogout}
              variant="ghost"
              size="sm"
              className="h-8 w-8 md:h-9 md:w-9 p-0 hover:bg-destructive/10 hover:text-destructive transition-all hover:scale-105 flex-shrink-0"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </Button>
          </div>

          {/* Mobile: Theme Toggle e Logout apenas */}
          <div className="flex md:hidden items-center gap-0.5 border-l border-border/30 dark:border-border/20 pl-1.5 ml-0.5 flex-shrink-0">
            <ThemeToggle />
            <Button
              onClick={onLogout}
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive transition-all hover:scale-105 flex-shrink-0"
              title="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

      </div>
    </header>
  );
}








