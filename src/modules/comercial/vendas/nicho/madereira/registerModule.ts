
import { ModuleRegistry } from "@/core/registry/ModuleRegistry";
import { ModuleConfig } from "@/core/registry/ModuleConfig";

// Steps
import { WoodCustomerStepAdapter } from "./components/steps/WoodCustomerStepAdapter";
import { WoodItemSelectionStep } from "./components/steps/WoodItemSelectionStep";
import { GenericPaymentStep, GenericReviewStep } from "@/modules/comercial/vendas/_base/components/steps";

// Stock Components
import { StockDashboard } from "@/modules/operacional/estoque/nicho/madereira/components/StockDashboard";
import { DofLotesPage } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLotesPage";
import { StockMovementsPage } from "@/modules/operacional/estoque/nicho/madereira/components/StockMovementsPage";
import { InventoryPage } from "@/modules/operacional/estoque/nicho/madereira/components/InventoryPage";
import { StockEntryPage } from "@/modules/operacional/estoque/nicho/madereira/components/StockEntryPage";
import { StockExitPage } from "@/modules/operacional/estoque/nicho/madereira/components/StockExitPage";

// Key Constants
export const WOOD_MODULE_KEYS = {
    CUSTOMER: 'wood_customer_step',
    ITEMS: 'wood_item_selection',
    PAYMENT: 'generic_payment',
    REVIEW: 'generic_review',
    
    // Stock Keys
    STOCK_DASHBOARD: 'stock_dashboard',
    STOCK_DOF: 'wood_dof_manager',
    STOCK_MOVEMENTS: 'stock_movements',
    STOCK_INVENTORY: 'stock_inventory',
    STOCK_ENTRY: 'stock_entry',
    STOCK_EXIT: 'stock_exit'
};

// Configuração Padrão para Madeireira
export const WOOD_STOCK_CONFIG: ModuleConfig['stock_module'] = {
    enabled: true,
    tabs: [
        { id: 'dashboard', label: 'Dashboard', type: WOOD_MODULE_KEYS.STOCK_DASHBOARD, icon: 'LayoutDashboard' },
        { id: 'dof', label: 'DOF / Lotes', type: WOOD_MODULE_KEYS.STOCK_DOF, icon: 'TreePine', enabled: true },
        { id: 'entrada', label: 'Entradas', type: WOOD_MODULE_KEYS.STOCK_ENTRY, icon: 'Package' },
        { id: 'saida', label: 'Saídas', type: WOOD_MODULE_KEYS.STOCK_EXIT, icon: 'Package' },
        { id: 'movimentacoes', label: 'Histórico', type: WOOD_MODULE_KEYS.STOCK_MOVEMENTS, icon: 'Boxes' },
        { id: 'inventario', label: 'Inventário', type: WOOD_MODULE_KEYS.STOCK_INVENTORY, icon: 'ClipboardList' }
    ]
};

export const WOOD_SALES_CONFIG: ModuleConfig['sales_flow'] = {
    enabled: true,
    title: "Orçamento Madeireira",
    steps: [
        { id: 'customer', type: WOOD_MODULE_KEYS.CUSTOMER, title: 'Cliente' },
        { id: 'items', type: WOOD_MODULE_KEYS.ITEMS, title: 'Itens' },
        { id: 'payment', type: WOOD_MODULE_KEYS.PAYMENT, title: 'Pagamento' },
        { id: 'review', type: WOOD_MODULE_KEYS.REVIEW, title: 'Revisão' }
    ]
};

// Configuração para Móveis (mesmos steps, branding diferente)
export const FURNITURE_SALES_CONFIG: ModuleConfig['sales_flow'] = {
    enabled: true,
    title: "Orçamento Móveis",
    steps: [
        { id: 'customer', type: WOOD_MODULE_KEYS.CUSTOMER, title: 'Cliente' },
        { id: 'items', type: WOOD_MODULE_KEYS.ITEMS, title: 'Itens' },
        { id: 'payment', type: WOOD_MODULE_KEYS.PAYMENT, title: 'Pagamento' },
        { id: 'review', type: WOOD_MODULE_KEYS.REVIEW, title: 'Revisão' }
    ]
};

// Função de Registro (Chamada no Boot do App ou do Módulo)
export function registerMadereiraModule() {
    // Sales
    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.CUSTOMER,
        name: "Seleção de Cliente (Madeireira)",
        type: 'component',
        component: WoodCustomerStepAdapter
    });

    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.ITEMS,
        name: "Seleção de Itens (Madeireira + DOF)",
        type: 'component',
        component: WoodItemSelectionStep
    });

    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.PAYMENT,
        name: "Pagamento Genérico",
        type: 'component',
        component: GenericPaymentStep
    });

    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.REVIEW,
        name: "Revisão Genérica",
        type: 'component',
        component: GenericReviewStep
    });

    // Stock
    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_DASHBOARD,
        name: "Dashboard Estoque",
        type: 'component',
        component: StockDashboard
    });

    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_DOF,
        name: "Gestão DOF",
        type: 'component',
        component: DofLotesPage
    });

    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_MOVEMENTS,
        name: "Movimentações",
        type: 'component',
        component: StockMovementsPage
    });
    
    ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_INVENTORY,
        name: "Inventário",
        type: 'component',
        component: InventoryPage
    });

     ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_ENTRY,
        name: "Entrada de Estoque",
        type: 'component',
        component: StockEntryPage
    });

     ModuleRegistry.registerFeature({
        id: WOOD_MODULE_KEYS.STOCK_EXIT,
        name: "Saída de Estoque",
        type: 'component',
        component: StockExitPage
    });

    console.log("✅ Módulo Madeireira Registrado no Registry.");
}
