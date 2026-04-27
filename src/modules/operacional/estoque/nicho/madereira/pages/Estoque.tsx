import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { 
  ArrowDownToLine, ArrowLeft, ArrowUpFromLine, BookOpen, Boxes, ClipboardList, 
  FileText, History, LayoutDashboard, Lock, Package, PackageCheck, PanelLeftClose, PanelLeftOpen,
  Plus, Shield, TreePine
} from "lucide-react";

import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { NoCompanyAccess } from "@/core/ui/components/NoCompanyAccess";
import { 
  ModuleContainer, 
  ModuleDataToolbar, 
  ModuleHeader, 
  ModuleTabList,
  ModuleTabTrigger,
  ModuleTableProvider
} from "@/core/ui/Layout/module-ui";
import { Button } from "@/core/ui/library/button";
import { Tabs } from "@/core/ui/library/tabs";
import { cn } from "@/core/ui/utils";

import { registerMadereiraModule } from "@/modules/comercial/vendas/nicho/madereira/registerModule";

// Components
import { StockDashboard } from "../components/StockDashboard";
import { DofLotesPage } from "../components/dof/DofLotesPage";
import { StockEntryPage } from "../components/StockEntryPage";
import { StockExitPage } from "../components/StockExitPage";
import { StockMovementsPage } from "../components/StockMovementsPage";
import { InventoryPage } from "../components/InventoryPage";
import { CreateDofLoteDialogRefactored } from "../components/dof/CreateDofLoteDialogRefactored";
import { CreateStockEntryDialog } from "../components/CreateStockEntryDialog";
import { StockImportExport } from "../components/StockImportExport";

const Estoque = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { data: companyData, isRealSuperAdmin, isLoading: isScopeLoading } = useCompanyScope();
    const effectiveCompanyId = companyData?.companyId || '';
    const isMadereira = companyData?.companyCode === 'MADEIRAS';

    // Ensure Module is Registered (keeping consumption model)
    useEffect(() => {
        registerMadereiraModule();
    }, []);

    const [activeSection, setActiveSection] = useState('dashboard');
    const [isNewDofOpen, setIsNewDofOpen] = useState(false);
    const [isNewStockEntryOpen, setIsNewStockEntryOpen] = useState(false);
    const [currentModuleTab, setCurrentModuleTab] = useState('estoque');
    const [isCollapsed, setIsCollapsed] = useState(false);

    // Sync Path with Active Section
    useEffect(() => {
        const path = location.pathname;
        setCurrentModuleTab('estoque');

        if (path.includes('/dashboard')) setActiveSection('dashboard');
        else if (path.includes('/inventario')) setActiveSection('inventario');
        else if (path.includes('/dof') || path.includes('/lotes')) setActiveSection('dof');
        else if (path.includes('/entrada')) setActiveSection('entrada');
        else if (path.includes('/saida')) setActiveSection('saida');
        else if (path.includes('/movimentacoes') || path.includes('/historico')) setActiveSection('movimentacoes');
        else setActiveSection('dashboard'); // Default
        
    }, [location.pathname]);

    const sidebarGroups = [
        {
            title: "Visão Geral",
            items: [
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/produtos/estoque/dashboard' }
            ]
        },
        ...(isMadereira ? [{
            title: "Fiscal & Lotes",
            items: [
                { id: 'dof', label: 'DOF / Lotes', icon: FileText, path: '/produtos/estoque/dof' }
            ]
        }] : []),
        {
            title: "Movimentações",
            items: [
                { id: 'entrada', label: 'Entrada', icon: ArrowDownToLine, path: '/produtos/estoque/entrada' },
                { id: 'saida', label: 'Saída', icon: ArrowUpFromLine, path: '/produtos/estoque/saida' },
                { id: 'movimentacoes', label: 'Histórico', icon: History, path: '/produtos/estoque/movimentacoes' }
            ]
        },
        {
            title: "Gestão",
            items: [
                { id: 'inventario', label: 'Inventário', icon: ClipboardList, path: '/produtos/estoque/inventario' }
            ]
        }
    ];

    // P0 fix 27/04/2026: usuário sem empresa vinculada vê card amigável
    if (!isScopeLoading && !effectiveCompanyId) {
        return (
            <ModularLayout>
                <NoCompanyAccess />
            </ModularLayout>
        );
    }

    return (
        <ModuleTableProvider>
            <ModularLayout>
                <ModuleContainer>
                    <Tabs value={currentModuleTab} className="w-full flex flex-col h-full">
                        <ModuleHeader
                            title="Gestão de Produtos"
                            subtitle="Catálogo, Estoque e Movimentações"
                            icon={Package}
                            backLink="/home"
                            sidebarWidth={isCollapsed ? 70 : undefined}
                            className="border-b-0"
                        >
                            <ModuleTabList>
                                <ModuleTabTrigger value="catalogo" onClick={() => navigate('/produtos/catalogo')} icon={BookOpen}>
                                    Catálogo
                                </ModuleTabTrigger>
                                <ModuleTabTrigger value="estoque" icon={PackageCheck}>
                                    Estoque
                                </ModuleTabTrigger>
                            </ModuleTabList>
                            <StockImportExport
                                companyId={effectiveCompanyId}
                                companyCode={companyData?.companyCode}
                                products={[]}
                            />
                        </ModuleHeader>

                        <div className="flex-1 flex min-h-0 relative overflow-hidden bg-background/50">
                             {/* --- SIDEBAR --- */}
                            <aside 
                                className={cn(
                                    "border-r border-border/40 bg-muted/10 flex flex-col transition-all duration-300 ease-in-out relative group/sidebar",
                                    isCollapsed ? "w-[70px]" : "w-64"
                                )}
                            >
                                {/* Primary Action Area */}
                                <div className={cn(
                                    "p-4 border-b border-border/40 transition-all duration-300 flex flex-col gap-2",
                                    isCollapsed ? "items-center" : "px-4 py-6"
                                )}>
                                    <Button
                                        onClick={() => setIsNewStockEntryOpen(true)}
                                        className={cn(
                                            "font-bold uppercase tracking-wide bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-md hover:shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]",
                                            isCollapsed 
                                                ? "h-10 w-10 rounded-full p-0 flex items-center justify-center" 
                                                : "h-9 w-full px-4 text-[11px] rounded-xl gap-2"
                                        )}
                                        title={isCollapsed ? "Nova Entrada" : undefined}
                                    >
                                        <Plus className={cn("shrink-0", isCollapsed ? "h-5 w-5" : "h-3.5 w-3.5")} />
                                        {!isCollapsed && <span>Nova Entrada</span>}
                                    </Button>

                                    {isMadereira && (
                                    <Button
                                        onClick={() => setIsNewDofOpen(true)}
                                        variant="outline"
                                        className={cn(
                                            "font-bold uppercase tracking-wide border-amber-500/50 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-all hover:scale-[1.02] active:scale-[0.98]",
                                            isCollapsed 
                                                ? "h-10 w-10 rounded-full p-0 flex items-center justify-center" 
                                                : "h-9 w-full px-4 text-[11px] rounded-xl gap-2"
                                        )}
                                        title={isCollapsed ? "Novo Lote DOF" : undefined}
                                    >
                                        <Shield className={cn("shrink-0", isCollapsed ? "h-5 w-5" : "h-3.5 w-3.5")} />
                                        {!isCollapsed && <span>Novo Lote DOF</span>}
                                    </Button>
                                    )}
                                </div>

                                <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-primary/10 hover:scrollbar-thumb-primary/30">
                                    {sidebarGroups.map((group) => (
                                        group.items.length > 0 && (
                                        <div key={group.title} className="flex flex-col gap-2">
                                            <h4 className={cn(
                                                "text-[10px] font-bold text-muted-foreground/70 uppercase tracking-wider flex items-center h-6 transition-all duration-300",
                                                isCollapsed ? "justify-center px-0" : "justify-between px-3"
                                            )}>
                                                {isCollapsed ? (
                                                    <span className="w-4 h-0.5 bg-muted-foreground/20 rounded-full" />
                                                ) : (
                                                    group.title
                                                )}
                                            </h4>
                                            <div className="flex flex-col gap-1">
                                                {group.items.map((item) => {
                                                    const isActive = activeSection === item.id;
                                                    const Icon = item.icon;
                                                    return (
                                                        <button
                                                            key={item.id}
                                                            onClick={() => navigate(item.path)}
                                                            title={isCollapsed ? item.label : undefined}
                                                            className={cn(
                                                                "flex items-center gap-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 group relative outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
                                                                isCollapsed ? "justify-center px-2" : "px-3",
                                                                isActive 
                                                                    ? "bg-primary/10 text-primary shadow-sm" 
                                                                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                                            )}
                                                        >
                                                            <Icon className={cn(
                                                                "shrink-0 transition-all duration-200", 
                                                                isActive ? "text-primary fill-primary/20" : "text-muted-foreground/70",
                                                                isCollapsed ? "h-5 w-5" : "h-4 w-4"
                                                            )} />
                                                            
                                                            {!isCollapsed && (
                                                                <span className="truncate">{item.label}</span>
                                                            )}
                                                            
                                                            {isActive && (
                                                                <div className={cn(
                                                                    "absolute left-0 bg-primary rounded-r-full transition-all duration-300",
                                                                    isCollapsed ? "h-8 w-1 -left-3" : "h-6 w-1 -left-[1px]"
                                                                )} />
                                                            )}
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                        )
                                    ))}
                                </div>

                                {/* Toggle Button - DATAHOLE: Não remover o efeito glass ou alterar altura/padding, alinhado com ModuleDataTable */}
                                <div className="py-3 px-6 border-t border-border/40 bg-background/95 backdrop-blur-md">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setIsCollapsed(!isCollapsed)}
                                        className={cn(
                                            "w-full flex items-center gap-2 text-muted-foreground hover:text-foreground transition-all duration-300",
                                            isCollapsed ? "justify-center px-0 h-9 rounded-xl" : "justify-start px-3 h-7"
                                        )}
                                    >
                                        {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                                        {!isCollapsed && <span className="text-xs uppercase font-bold tracking-wider">Recolher Menu</span>}
                                    </Button>
                                </div>
                            </aside>

                            {/* --- MAIN CONTENT AREA --- */}
                            <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
                                
                                <div className="flex-1 overflow-hidden relative flex flex-col p-0">
                                    {activeSection === 'dashboard' && (
                                         <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <StockDashboard companyId={effectiveCompanyId} />
                                         </div>
                                    )}
                                    {activeSection === 'dof' && isMadereira && (
                                        <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <DofLotesPage />
                                        </div>
                                    )}
                                    {activeSection === 'entrada' && (
                                        <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <StockEntryPage companyId={effectiveCompanyId} />
                                        </div>
                                    )}
                                    {activeSection === 'saida' && (
                                        <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <StockExitPage companyId={effectiveCompanyId} />
                                        </div>
                                    )}
                                    {activeSection === 'movimentacoes' && (
                                        <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <StockMovementsPage companyId={effectiveCompanyId} />
                                        </div>
                                    )}
                                    {activeSection === 'inventario' && (
                                        <div className="flex-1 overflow-auto animate-in fade-in zoom-in-95 duration-200">
                                            <InventoryPage companyId={effectiveCompanyId} />
                                        </div>
                                    )}
                                </div>
                            </main>
                        </div>
                    </Tabs>
                    
                    {isMadereira && (
                    <CreateDofLoteDialogRefactored 
                        open={isNewDofOpen} 
                        onOpenChange={setIsNewDofOpen} 
                        companyId={effectiveCompanyId} 
                    />
                    )}

                    <CreateStockEntryDialog
                        open={isNewStockEntryOpen}
                        onOpenChange={setIsNewStockEntryOpen}
                        companyId={effectiveCompanyId}
                    />
                </ModuleContainer>
            </ModularLayout>
        </ModuleTableProvider>
    );
};

export default Estoque;
