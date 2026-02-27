
export interface SalesStepConfig {
  id: string;
  type: string; // Key map to Registry
  title?: string;
  config?: Record<string, unknown>;
}

export interface StockTabConfig {
  id: string;
  label: string;
  type: string; // Key map to Registry
  enabled?: boolean;
  icon?: string; // lucide icon name
}

export interface ModuleConfig {
  module_niche: string;
  
  sales_flow: {
    enabled: boolean;
    title: string;
    steps: SalesStepConfig[];
  };

  stock_module: {
    enabled: boolean;
    tabs: StockTabConfig[];
  };
}

// Default/Fallback Configuration (Partial)
export const DEFAULT_MODULE_CONFIG: Partial<ModuleConfig> = {
  sales_flow: {
    enabled: true,
    title: "Nova Venda",
    steps: []
  },
  stock_module: {
    enabled: true,
    tabs: []
  }
};
