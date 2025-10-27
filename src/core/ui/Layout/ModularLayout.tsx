/**
 * Modular Layout - 100% Genérico e Portável
 * 
 * Layout completo que usa DynamicSidebar e pode ser usado em qualquer projeto.
 * Totalmente configurável e reutilizável.
 */

import React, { ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger } from '@/core/ui/library/sidebar';
import { DynamicSidebar } from '../DynamicSidebar';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { Store, Factory, Search, Bell, Settings, LogOut, X, User } from 'lucide-react';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { ThemeToggle } from '@/core/ui/components/ThemeToggle';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import grupoBaraoLogo from '@/assets/grupo-barao-logo.png';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/core/ui/library/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';
import { Input } from '@/core/ui/library/input';

export interface ModularLayoutProps {
  /** Conteúdo principal */
  children: ReactNode;
  /** Usar sidebar dinâmico */
  useDynamicSidebar?: boolean;
  /** Componente de sidebar customizado */
  sidebarComponent?: ReactNode;
  /** Label do sidebar */
  sidebarLabel?: string;
  /** Classe CSS do container principal */
  className?: string;
  /** Classe CSS do conteúdo */
  contentClassName?: string;
  /** Mostrar header (default: true) */
  showHeader?: boolean;
  /** Componente de header customizado */
  headerComponent?: ReactNode;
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
  useDynamicSidebar = false,
  sidebarComponent,
  sidebarLabel,
  className,
  contentClassName,
  showHeader = true,
  headerComponent
}: ModularLayoutProps) {
  const { signOut, user } = useAuth();
  const { isAdmin, companies, setCompanyId, data: companyScope } = useCompanyScope();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  
  // Simulação de notificações não lidas (substituir por API real)
  const [unreadNotifications, setUnreadNotifications] = useState(3);

  const handleLogout = async () => {
    await signOut();
  };

  // Determinar empresa selecionada - DINÂMICO
  const companyId = companyScope?.companyId;
  
  const selectedCompany = useMemo(() => {
    if (!isAdmin || !companyId || companies.length === 0) return null;
    return companies.find(c => c.id === companyId) || null;
  }, [isAdmin, companyId, companies]);

  // Debug crítico
  console.log('[ModularLayout] 🔍 Estado completo:', {
    'companyScope.companyId': companyScope?.companyId,
    companyId,
    isAdmin,
    'selectedCompany': selectedCompany?.name || null,
    'localStorage': localStorage.getItem("currentCompanyId"),
    'companies': companies.length
  });

  return (
    <SidebarProvider>
      <div className={`min-h-screen flex w-full mp-premium-bg ${className || ''}`}>
        {/* Sidebar - apenas se habilitado */}
        {(useDynamicSidebar || sidebarComponent) && (
          sidebarComponent || (
            <DynamicSidebar 
              groupLabel={sidebarLabel || 'Menu Principal'}
              autoInit={true}
            />
          )
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          {showHeader && (
            headerComponent || (
              <header className="h-16 flex items-center border-b border-border/40 bg-gradient-to-r from-primary/5 via-primary/3 to-primary/5 backdrop-blur-sm mx-4 mt-2 mb-2 px-6 rounded-2xl shadow-lg sticky top-0 z-40">
                <div className="flex h-full w-full items-center justify-between gap-6">
                  
                  {/* LEFT: Brand */}
                  <div className="flex items-center space-x-3 flex-shrink-0">
                    <img 
                      src={grupoBaraoLogo} 
                      alt="Grupo Barão" 
                      className="w-8 h-8 logo-glow rounded-lg" 
                    />
                    <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
                      Barão Hub
                    </h1>
                  </div>

                  {/* CENTER: Company Selector (destaque) - DINÂMICO */}
                  {isAdmin && companies.length > 0 && (
                    <div className="flex bg-white dark:bg-muted/30 rounded-lg p-1 shadow-sm border border-border/30 dark:border-border/25">
                      {companies.map((company, index) => {
                        const isSelected = companyId === company.id;
                        const isMoveis = company.code === 'MOVEIS';
                        const isMadeiras = company.code === 'MADEIRAS';
                        
                        return (
                          <Button
                            key={company.id}
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              console.log('[ModularLayout] 🔥 CLICOU', company.name, '- ID:', company.id);
                              setCompanyId(company.id);
                            }}
                            className={`flex items-center space-x-2 transition-all rounded-lg ${
                              isSelected
                                ? isMoveis
                                  ? "!bg-gradient-to-r !from-[hsl(217,91%,60%)] !to-[hsl(270,91%,65%)] text-white hover:!from-[hsl(217,91%,55%)] hover:!to-[hsl(270,91%,60%)] shadow-md hover:shadow-lg"
                                  : isMadeiras
                                  ? "!bg-gradient-to-r !from-[hsl(142,76%,36%)] !to-[hsl(180,70%,40%)] text-white hover:!from-[hsl(142,76%,32%)] hover:!to-[hsl(180,70%,36%)] shadow-md hover:shadow-lg"
                                  : "!bg-gradient-to-r !from-primary !to-primary-gradient text-white shadow-md"
                                : isMoveis
                                ? "text-foreground dark:text-foreground/90 hover:!bg-[hsl(217,91%,60%)]/10 dark:hover:!bg-[hsl(217,91%,60%)]/20 hover:text-[hsl(217,91%,60%)] dark:hover:text-[hsl(217,91%,70%)]"
                                : isMadeiras
                                ? "text-foreground dark:text-foreground/90 hover:!bg-[hsl(142,76%,36%)]/10 dark:hover:!bg-[hsl(142,76%,36%)]/20 hover:text-[hsl(142,76%,36%)] dark:hover:text-[hsl(142,76%,45%)]"
                                : "text-foreground dark:text-foreground/90 hover:!bg-primary/10 dark:hover:!bg-primary/20 hover:text-primary"
                            }`}
                          >
                            {isMoveis ? <Store className="w-4 h-4" /> : isMadeiras ? <Factory className="w-4 h-4" /> : <Store className="w-4 h-4" />}
                            <span className="hidden lg:inline">{company.name}</span>
                          </Button>
                        );
                      })}
                    </div>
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
                        onClick={() => setSearchOpen(true)}
                      >
                        <Search className="w-4 h-4" />
                      </Button>

                      {/* Notifications */}
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="relative hover:bg-primary/10 hover:text-primary transition-all hover:scale-105 !overflow-visible" 
                        onClick={() => setNotificationsOpen(true)}
                      >
                        <Bell className="w-4 h-4" />
                        {unreadNotifications > 0 && (
                          <Badge className="absolute -top-2 -right-2 min-w-[20px] h-[20px] px-1.5 flex items-center justify-center bg-red-500 dark:bg-red-600 text-white dark:text-white border-2 border-background animate-pulse text-[11px] font-bold leading-none rounded-full">
                            {unreadNotifications > 9 ? '9+' : unreadNotifications}
                          </Badge>
                        )}
                      </Button>

                      {/* Settings Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="hover:bg-primary/10 hover:text-primary transition-all hover:scale-105"
                          >
                            <Settings className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <Link to="/configuracoes">
                            <DropdownMenuItem className="cursor-pointer">
                              <Settings className="mr-2 h-4 w-4" />
                              <span>Configurações</span>
                            </DropdownMenuItem>
                          </Link>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                            onClick={handleLogout}
                          >
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Sair do Sistema</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    {/* User Section */}
                    <div className="hidden md:flex items-center gap-2 border-l border-border/30 dark:border-border/20 pl-3 ml-1">
                      {/* Theme Toggle */}
                      <ThemeToggle />
                      
                      <div className="flex flex-col items-end">
                        <span className="text-xs font-medium text-foreground dark:text-foreground/90">
                          {user?.email?.split('@')[0]}
                        </span>
                        <span className="text-[10px] text-muted-foreground dark:text-muted-foreground/70">
                          {user?.email?.split('@')[1]}
                        </span>
                      </div>
                      
                      <Button
                        onClick={handleLogout}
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
            )
          )}

          {/* Main Content */}
          <main 
            className={`flex-1 overflow-hidden ${contentClassName || ''}`}
            role="main"
            aria-label="Conteúdo principal"
          >
            <div className="animate-fade-in">
              {children}
            </div>
          </main>
        </div>

        {/* Search Dialog */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Buscar</DialogTitle>
              <DialogDescription>
                Busque por módulos, páginas, clientes, produtos...
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Input 
                placeholder="Digite para buscar..." 
                className="w-full"
                autoFocus
              />
              <div className="text-sm text-muted-foreground">
                💡 Dica: Use atalhos como "@cliente", "#produto", "mod:comercial"
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Notifications Dialog */}
        <Dialog open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-primary" />
                    Notificações
                    {unreadNotifications > 0 && (
                      <Badge className="bg-red-500 text-white">
                        {unreadNotifications}
                      </Badge>
                    )}
                  </DialogTitle>
                  <DialogDescription>
                    {unreadNotifications > 0 
                      ? `Você tem ${unreadNotifications} notificação${unreadNotifications > 1 ? 'ões' : ''} não lida${unreadNotifications > 1 ? 's' : ''}`
                      : 'Você não tem notificações não lidas'
                    }
                  </DialogDescription>
                </div>
                {unreadNotifications > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setUnreadNotifications(0)}
                    className="text-xs hover:bg-primary/10 hover:text-primary"
                  >
                    Marcar todas como lidas
                  </Button>
                )}
              </div>
            </DialogHeader>
            <div className="space-y-3 py-4 max-h-[400px] overflow-y-auto">
              {unreadNotifications > 0 ? (
                <>
                  {/* Notificação 1 - Nova Venda */}
                  <div 
                    className="p-4 border-l-4 border-l-green-500 bg-gradient-to-r from-green-50/50 to-transparent dark:from-green-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                    onClick={() => {
                      setUnreadNotifications(prev => Math.max(0, prev - 1));
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">Nova venda registrada</p>
                          <Badge className="bg-green-500 dark:bg-green-600 text-white border-0 flex-shrink-0">Nova</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          Pedido #1234 - <span className="font-semibold text-green-600 dark:text-green-400">R$ 5.400,00</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 5 minutos</p>
                      </div>
                    </div>
                  </div>

                  {/* Notificação 2 - Estoque Baixo */}
                  <div 
                    className="p-4 border-l-4 border-l-yellow-500 bg-gradient-to-r from-yellow-50/50 to-transparent dark:from-yellow-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                    onClick={() => {
                      setUnreadNotifications(prev => Math.max(0, prev - 1));
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <Bell className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">Produto em estoque baixo</p>
                          <Badge className="bg-yellow-500 dark:bg-yellow-600 text-white border-0 flex-shrink-0">Alerta</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          Mesa Colonial - <span className="font-semibold text-yellow-600 dark:text-yellow-400">Apenas 2 unidades</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 1 hora</p>
                      </div>
                    </div>
                  </div>

                  {/* Notificação 3 - Reunião */}
                  <div 
                    className="p-4 border-l-4 border-l-blue-500 bg-gradient-to-r from-blue-50/50 to-transparent dark:from-blue-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                    onClick={() => {
                      setUnreadNotifications(prev => Math.max(0, prev - 1));
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">Reunião agendada</p>
                          <Badge className="bg-blue-500 dark:bg-blue-600 text-white border-0 flex-shrink-0">Nova</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5">
                          Planejamento semanal - <span className="font-semibold text-blue-600 dark:text-blue-400">Amanhã às 14h</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 2 horas</p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Bell className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Nenhuma notificação nova
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Você está em dia! 🎉
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </SidebarProvider>
  );
}

export default ModularLayout;



