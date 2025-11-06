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
    <header className="h-16 flex items-center border-b border-border/40 bg-gradient-to-r from-primary/5 via-primary/3 to-primary/5 backdrop-blur-sm mx-4 mt-2 mb-2 px-6 rounded-2xl shadow-lg sticky top-0 z-40">
      <div className="flex h-full w-full items-center justify-between gap-6">
        
        {/* LEFT: Brand */}
        <div className="flex items-center space-x-3 flex-shrink-0">
          {isSuperAdmin && isSidebarVisible && (
            <SidebarTrigger 
              className="p-2 rounded-lg transition-all text-foreground hover:text-white hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:shadow-md hover:scale-105"
              aria-label="Alternar menu lateral"
            />
          )}
          <img 
            src={grupoBaraoLogo} 
            alt="Grupo Barão" 
            className="w-8 h-8 logo-glow rounded-lg" 
          />
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
            {displayTitle}
          </h1>
        </div>

        {/* CENTER: Company Selector */}
        {isAdmin && companies.length > 0 && (
          <CompanySelector
            companies={companies}
            currentCompanyId={currentCompanyId}
            onCompanyChange={onCompanyChange}
          />
        )}

        {/* RIGHT: Actions & User */}
        <div className="flex items-center gap-2 flex-shrink-0">
          
          {/* Action Buttons Group */}
          <div className="flex items-center gap-1">
            {/* Search */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="hover:bg-primary/10 hover:text-primary transition-all hover:scale-105"
              onClick={onSearchClick}
            >
              <Search className="w-4 h-4" />
            </Button>

            {/* Notifications */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="relative hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 !overflow-visible" 
              onClick={onNotificationsClick}
            >
              <Bell className="w-4 h-4" />
              <NotificationBadge count={unreadNotifications} />
            </Button>

            {/* Settings */}
            <Link to="/configuracoes">
              <Button 
                variant="ghost" 
                size="sm" 
                className="hover:bg-primary/10 hover:text-primary transition-all hover:scale-105"
              >
                <Settings className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          {/* User Section */}
          <div className="hidden md:flex items-center gap-2 border-l border-border/30 dark:border-border/20 pl-3 ml-1">
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {userEmail && (
              <div className="flex flex-col items-end">
                <span className="text-xs font-medium text-foreground dark:text-foreground/90">
                  {userEmail.split('@')[0]}
                </span>
                <span className="text-[10px] text-muted-foreground dark:text-muted-foreground/70">
                  {userEmail.split('@')[1]}
                </span>
              </div>
            )}
            
            <Button
              onClick={onLogout}
              variant="ghost"
              size="sm"
              className="hover:bg-destructive/10 hover:text-destructive transition-all hover:scale-105"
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








