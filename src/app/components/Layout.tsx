import { ReactNode, useMemo } from "react";
import { Link } from "react-router-dom";

interface CompanyRecord {
  id: string;
  code?: string | null;
  trade_name?: string | null;
  legal_name?: string | null;
}
import { DynamicSidebar } from "@/core/ui/DynamicSidebar/DynamicSidebar";
import { SidebarProvider, SidebarTrigger } from "@/core/ui/library/sidebar";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Bell, Factory, LogOut, Search, Settings, Store, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { ThemeToggle } from '@/core/ui/components/ThemeToggle';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useSidebarPreference } from "@/core/hooks/useSidebarPreference";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import baraoHubLogo from '@/assets/logo-barao-hub.png';

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const { signOut, user } = useAuth();
  const { isAdmin, companies, setCompanyId, data: companyScope } = useCompanyScope();
  const { isSidebarVisible } = useSidebarPreference();
  const isSuperAdmin = useIsSuperAdmin();

  // Debug
  console.log('[Layout] useCompanyScope data:', {
    isAdmin,
    companies,
    companyScope,
    companiesLength: companies?.length
  });

  const handleLogout = async () => {
    await signOut();
  };

  // Determinar empresa selecionada - usando useMemo para garantir reatividade
  const companyId = companyScope?.companyId;
  
  const selectedCompanyType = useMemo(() => {
    if (!companyId || companies.length === 0) return null;
    
    const currentCompany = companies.find((c: unknown) => (c as CompanyRecord).id === companyId);
    const code = (currentCompany as CompanyRecord | undefined)?.code;
    
    console.log('[Layout] useMemo - selectedCompanyType calculado:', {
      companyId,
      currentCompany,
      code,
      result: code === 'MOVEIS' ? 'moveis' : code === 'MADEIRAS' ? 'madeiras' : null
    });
    
    if (code === 'MOVEIS') return 'moveis';
    if (code === 'MADEIRAS') return 'madeiras';
    return null;
  }, [companyId, companies]);
  
  console.log('[Layout] Render - Estado atual:', {
    companyId,
    selectedCompanyType,
    companiesCount: companies.length
  });

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full mp-premium-bg">
        {isSuperAdmin && isSidebarVisible && <DynamicSidebar autoInit={true} groupLabel="Menu Principal" />}
        <div className="flex-1 flex flex-col">
          <header className="h-16 flex items-center border-b border-border/40 bg-gradient-to-r from-primary/5 via-background to-primary/5 backdrop-blur-sm mx-4 mt-2 mb-2 px-6 rounded-2xl shadow-lg sticky top-0 z-40">
            <div className="flex h-full w-full items-center justify-between">
              {/* Left Side - Logo e Título */}
              <div className="flex items-center space-x-4">
                {isSuperAdmin && isSidebarVisible && (
                  <SidebarTrigger 
                    className="p-2 rounded-lg transition-all text-foreground hover:text-white hover:bg-gradient-to-r hover:from-primary hover:to-primary-gradient hover:shadow-md hover:scale-105"
                    aria-label="Alternar menu lateral"
                  />
                )}
                <img 
                  src={baraoHubLogo} 
                  alt="Barão Hub" 
                  className="w-10 h-10 object-contain" 
                />
                <h1 className="text-xl font-bold text-gradient-primary">Barão Hub</h1>
              </div>

              {/* Right Side - Funcionalidades */}
              <div className="flex items-center space-x-3">
                {/* Company Selector - apenas para admin/superadmin */}
                {isAdmin && companies.length > 0 && (
                  <div className="flex bg-muted/50 rounded-lg p-1 shadow-sm border border-border/30">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        console.log('[CLICK] Barão dos Móveis clicado');
                        console.log('[CLICK] Companies disponíveis:', companies);
                        console.log('[CLICK] setCompanyId function:', typeof setCompanyId);
                        
                        const baraoDosMoveis = companies.find((c: unknown) => (c as CompanyRecord).code === 'MOVEIS') as CompanyRecord | undefined;
                        console.log('[CLICK] Empresa encontrada:', baraoDosMoveis);
                        
                        if (baraoDosMoveis) {
                          console.log('[CLICK] Chamando setCompanyId com:', baraoDosMoveis.id);
                          setCompanyId(baraoDosMoveis.id);
                          console.log('[CLICK] setCompanyId chamado com sucesso!');
                        } else {
                          console.error('[CLICK] ❌ Empresa Barão dos Móveis (loja) não encontrada!');
                          console.log('[CLICK] Códigos disponíveis:', companies.map((c: unknown) => (c as CompanyRecord).code));
                        }
                      }}
                      className={`flex items-center space-x-2 transition-all ${
                        selectedCompanyType === "moveis" 
                          ? "bg-[hsl(217,91%,60%)] text-white hover:bg-[hsl(217,91%,60%)]/90 shadow-md" 
                          : "hover:bg-accent"
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      <span className="hidden lg:inline">Barão dos Móveis</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        console.log('[CLICK] Barão das Madeiras clicado');
                        console.log('[CLICK] Companies disponíveis:', companies);
                        
                        const baraoDasMadeiras = companies.find((c: unknown) => (c as CompanyRecord).code === 'MADEIRAS') as CompanyRecord | undefined;
                        console.log('[CLICK] Empresa encontrada:', baraoDasMadeiras);
                        
                        if (baraoDasMadeiras) {
                          console.log('[CLICK] Chamando setCompanyId com:', baraoDasMadeiras.id);
                          setCompanyId(baraoDasMadeiras.id);
                          console.log('[CLICK] setCompanyId chamado com sucesso!');
                        } else {
                          console.error('[CLICK] ❌ Empresa Barão das Madeiras (madereira) não encontrada!');
                          console.log('[CLICK] Códigos disponíveis:', companies.map((c: unknown) => (c as CompanyRecord).code));
                        }
                      }}
                      className={`flex items-center space-x-2 transition-all ${
                        selectedCompanyType === "madeiras" 
                          ? "bg-[hsl(142,76%,36%)] text-white hover:bg-[hsl(142,76%,36%)]/90 shadow-md" 
                          : "hover:bg-accent"
                      }`}
                    >
                      <Factory className="w-4 h-4" />
                      <span className="hidden lg:inline">Barão das Madeiras</span>
                    </Button>
                  </div>
                )}

                {/* Theme Toggle */}
                <ThemeToggle />

                {/* Search Button */}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="hover:bg-accent"
                  onClick={() => {
                    console.log('Busca clicada');
                  }}
                >
                  <Search className="w-4 h-4" />
                </Button>

                {/* Notifications Button */}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="relative hover:bg-accent" 
                  onClick={() => {
                    console.log('Notificações clicada');
                  }}
                >
                  <Bell className="w-4 h-4" />
                  <Badge className="absolute -top-1 -right-1 w-2 h-2 p-0 bg-red-500" />
                </Button>

                {/* Settings Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="hover:bg-accent">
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

                {/* User Info & Logout */}
                <div className="hidden md:flex items-center space-x-3 border-l border-border/30 pl-4 ml-2">
                  <span className="text-sm text-muted-foreground">
                    {user?.email}
                  </span>
                  <Button
                    onClick={handleLogout}
                    variant="ghost"
                    size="sm"
                    className="hover:bg-accent"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </header>
          <main 
            className="flex-1 overflow-hidden"
            role="main"
            aria-label="Conteúdo principal"
          >
            <div className="animate-fade-in">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Layout;
