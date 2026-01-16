/**
 * Mapeamento de Sistemas de Gestão → Áreas → Módulos
 * 
 * Define a hierarquia completa do sistema:
 * - Nível 1: Sistemas de Gestão (CRM, ERP, HR, etc.)
 * - Nível 2: Áreas funcionais (Comercial, Financeiro, etc.)
 * - Nível 3: Módulos específicos (CRM, Atendimento, etc.)
 */

import { SystemType } from './types';
import { 
  Building2, 
  Users, 
  Factory, 
  UserCheck, 
  TrendingUp, 
  Calendar, 
  Calculator, 
  Settings,
  Sparkles,
  Circle,
  DollarSign,
  Package,
  Truck,
  ShoppingCart,
  FileText,
  BarChart3,
  Zap,
  Handshake,
  Gift,
  Target,
  Briefcase,
  FolderKanban,
  MoreHorizontal,
  LucideIcon
} from 'lucide-react';

// Re-exportar para uso externo
export type { SystemType } from './types';

/**
 * Tema do Sistema de Gestão
 */
export interface SystemTheme {
  color: string;
  bgColor: string;
  hoverBg: string;
  textColor: string;
  borderColor: string;
  gradient: string;
  shadow: string;
  glow: string;
}

/**
 * Configuração de uma Área dentro de um Sistema
 */
export interface AreaConfig {
  id: string;
  name: string;
  description?: string;
  modules: string[]; // IDs dos módulos nesta área
  isSupermodule?: boolean; // Se a área agrupa submódulos
  icon?: LucideIcon; // Ícone da área
}

/**
 * Configuração de um Sistema de Gestão
 */
export interface SystemConfig {
  id: SystemType;
  name: string;
  description: string;
  areas: Record<string, AreaConfig>; // Áreas dentro deste sistema
  icon: LucideIcon;
  theme: SystemTheme;
}

/**
 * Mapeamento completo de todos os Sistemas de Gestão
 */
export const SYSTEMS: Record<SystemType, SystemConfig> = {
  crm: {
    id: 'crm',
    name: 'CRM',
    description: 'Customer Relationship Management - Gestão de relacionamento com clientes',
    icon: Users,
    theme: {
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-gradient-to-r from-blue-50/60 via-blue-50/40 to-transparent dark:from-blue-950/40 dark:via-blue-950/20 dark:to-transparent',
      hoverBg: 'hover:from-blue-100/80 hover:via-blue-100/60 hover:to-transparent dark:hover:from-blue-900/50 dark:hover:via-blue-900/30 dark:hover:to-transparent',
      textColor: 'text-blue-700 dark:text-blue-300',
      borderColor: 'border-blue-200/60 dark:border-blue-800/40',
      gradient: 'bg-gradient-to-r from-blue-500/10 to-blue-400/10',
      shadow: 'shadow-blue-500/10 dark:shadow-blue-500/20',
      glow: 'shadow-[0_0_12px_rgba(59,130,246,0.15)] dark:shadow-[0_0_12px_rgba(59,130,246,0.25)]'
    },
    areas: {
      comercial: {
        id: 'comercial',
        name: 'Comercial',
        description: 'Gestão comercial e vendas',
        modules: ['crm', 'atendimento', 'vendas', 'disparo', 'indicadores'],
        isSupermodule: true,
        icon: Users
      },
      'pos-venda': {
        id: 'pos-venda',
        name: 'Pós-venda',
        description: 'Gestão de pós-venda e suporte',
        modules: ['nps', 'suporte', 'garantias'],
        icon: Handshake
      }
    }
  },
  
  erp: {
    id: 'erp',
    name: 'ERP',
    description: 'Enterprise Resource Planning - Planejamento de recursos empresariais',
    icon: Factory,
    theme: {
      color: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-gradient-to-r from-purple-50/60 via-purple-50/40 to-transparent dark:from-purple-950/40 dark:via-purple-950/20 dark:to-transparent',
      hoverBg: 'hover:from-purple-100/80 hover:via-purple-100/60 hover:to-transparent dark:hover:from-purple-900/50 dark:hover:via-purple-900/30 dark:hover:to-transparent',
      textColor: 'text-purple-700 dark:text-purple-300',
      borderColor: 'border-purple-200/60 dark:border-purple-800/40',
      gradient: 'bg-gradient-to-r from-purple-500/10 to-purple-400/10',
      shadow: 'shadow-purple-500/10 dark:shadow-purple-500/20',
      glow: 'shadow-[0_0_12px_rgba(168,85,247,0.15)] dark:shadow-[0_0_12px_rgba(168,85,247,0.25)]'
    },
    areas: {
      financeiro: {
        id: 'financeiro',
        name: 'Financeiro',
        description: 'Gestão financeira',
        modules: ['fluxo-caixa', 'contas-pagar', 'contas-receber', 'dre'],
        icon: DollarSign
      },
      producao: {
        id: 'producao',
        name: 'Produção',
        description: 'Gestão de produção',
        modules: ['controle', 'qualidade', 'cronograma', 'recursos'],
        icon: Factory
      },
      estoque: {
        id: 'estoque',
        name: 'Estoque',
        description: 'Gestão de estoque',
        modules: ['inventario', 'alertas', 'movimentacoes', 'relatorios'],
        icon: Package
      },
      logistica: {
        id: 'logistica',
        name: 'Logística',
        description: 'Gestão logística',
        modules: ['rotas', 'rastreamento', 'frota', 'custos'],
        icon: Truck
      },
      fornecedores: {
        id: 'fornecedores',
        name: 'Fornecedores',
        description: 'Gestão de fornecedores',
        modules: ['cadastro', 'cotacoes', 'pedidos', 'avaliacao'],
        icon: ShoppingCart
      }
    }
  },
  
  hr: {
    id: 'hr',
    name: 'HR',
    description: 'Human Resources - Recursos Humanos',
    icon: UserCheck,
    theme: {
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-gradient-to-r from-green-50/60 via-green-50/40 to-transparent dark:from-green-950/40 dark:via-green-950/20 dark:to-transparent',
      hoverBg: 'hover:from-green-100/80 hover:via-green-100/60 hover:to-transparent dark:hover:from-green-900/50 dark:hover:via-green-900/30 dark:hover:to-transparent',
      textColor: 'text-green-700 dark:text-green-300',
      borderColor: 'border-green-200/60 dark:border-green-800/40',
      gradient: 'bg-gradient-to-r from-green-500/10 to-green-400/10',
      shadow: 'shadow-green-500/10 dark:shadow-green-500/20',
      glow: 'shadow-[0_0_12px_rgba(34,197,94,0.15)] dark:shadow-[0_0_12px_rgba(34,197,94,0.25)]'
    },
    areas: {
      rh: {
        id: 'rh',
        name: 'Recursos Humanos',
        description: 'Gestão de pessoas',
        modules: ['funcionarios', 'ponto', 'folha', 'treinamentos'],
        icon: UserCheck
      }
    }
  },
  
  marketing: {
    id: 'marketing',
    name: 'Marketing',
    description: 'Marketing e campanhas',
    icon: TrendingUp,
    theme: {
      color: 'text-orange-600 dark:text-orange-400',
      bgColor: 'bg-gradient-to-r from-orange-50/60 via-orange-50/40 to-transparent dark:from-orange-950/40 dark:via-orange-950/20 dark:to-transparent',
      hoverBg: 'hover:from-orange-100/80 hover:via-orange-100/60 hover:to-transparent dark:hover:from-orange-900/50 dark:hover:via-orange-900/30 dark:hover:to-transparent',
      textColor: 'text-orange-700 dark:text-orange-300',
      borderColor: 'border-orange-200/60 dark:border-orange-800/40',
      gradient: 'bg-gradient-to-r from-orange-500/10 to-orange-400/10',
      shadow: 'shadow-orange-500/10 dark:shadow-orange-500/20',
      glow: 'shadow-[0_0_12px_rgba(249,115,22,0.15)] dark:shadow-[0_0_12px_rgba(249,115,22,0.25)]'
    },
    areas: {
      marketing: {
        id: 'marketing',
        name: 'Marketing',
        description: 'Gestão de marketing',
        modules: ['google-ads', 'meta-ads', 'analytics', 'landing-pages'],
        icon: TrendingUp
      }
    }
  },
  
  gestao: {
    id: 'gestao',
    name: 'Gestão',
    description: 'Gestão empresarial e estratégica',
    icon: Calendar,
    theme: {
      color: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-gradient-to-r from-indigo-50/60 via-indigo-50/40 to-transparent dark:from-indigo-950/40 dark:via-indigo-950/20 dark:to-transparent',
      hoverBg: 'hover:from-indigo-100/80 hover:via-indigo-100/60 hover:to-transparent dark:hover:from-indigo-900/50 dark:hover:via-indigo-900/30 dark:hover:to-transparent',
      textColor: 'text-indigo-700 dark:text-indigo-300',
      borderColor: 'border-indigo-200/60 dark:border-indigo-800/40',
      gradient: 'bg-gradient-to-r from-indigo-500/10 to-indigo-400/10',
      shadow: 'shadow-indigo-500/10 dark:shadow-indigo-500/20',
      glow: 'shadow-[0_0_12px_rgba(99,102,241,0.15)] dark:shadow-[0_0_12px_rgba(99,102,241,0.25)]'
    },
    areas: {
      'gestao-interna': {
        id: 'gestao-interna',
        name: 'Gestão Interna',
        description: 'Gestão interna da empresa',
        modules: ['reunioes', 'atas', 'plano-acao', 'relatorios-ia'],
        icon: Briefcase
      },
      planejamento: {
        id: 'planejamento',
        name: 'Planejamento',
        description: 'Planejamento estratégico',
        modules: ['orcamento', 'okrs'],
        icon: Target
      },
      gestao: {
        id: 'gestao',
        name: 'Gestão',
        description: 'Gestão geral',
        modules: [], // Módulo simples
        icon: FolderKanban
      }
    }
  },
  
  precificacao: {
    id: 'precificacao',
    name: 'Precificação',
    description: 'Sistemas de precificação',
    icon: Calculator,
    theme: {
      color: 'text-cyan-600 dark:text-cyan-400',
      bgColor: 'bg-gradient-to-r from-cyan-50/60 via-cyan-50/40 to-transparent dark:from-cyan-950/40 dark:via-cyan-950/20 dark:to-transparent',
      hoverBg: 'hover:from-cyan-100/80 hover:via-cyan-100/60 hover:to-transparent dark:hover:from-cyan-900/50 dark:hover:via-cyan-900/30 dark:hover:to-transparent',
      textColor: 'text-cyan-700 dark:text-cyan-300',
      borderColor: 'border-cyan-200/60 dark:border-cyan-800/40',
      gradient: 'bg-gradient-to-r from-cyan-500/10 to-cyan-400/10',
      shadow: 'shadow-cyan-500/10 dark:shadow-cyan-500/20',
      glow: 'shadow-[0_0_12px_rgba(6,182,212,0.15)] dark:shadow-[0_0_12px_rgba(6,182,212,0.25)]'
    },
    areas: {
      'precificacao-madeiras': {
        id: 'precificacao-madeiras',
        name: 'Precificação Madeiras',
        description: 'Precificação para madeiras',
        modules: [], // Módulo simples
        icon: Calculator
      },
      'precificacao-moveis': {
        id: 'precificacao-moveis',
        name: 'Precificação Móveis',
        description: 'Precificação para móveis',
        modules: [], // Módulo simples
        icon: Calculator
      }
    }
  },
  
  parcerias: {
    id: 'parcerias',
    name: 'Parcerias',
    description: 'Gestão de parcerias e indicações',
    icon: Sparkles,
    theme: {
      color: 'text-pink-600 dark:text-pink-400',
      bgColor: 'bg-gradient-to-r from-pink-50/60 via-pink-50/40 to-transparent dark:from-pink-950/40 dark:via-pink-950/20 dark:to-transparent',
      hoverBg: 'hover:from-pink-100/80 hover:via-pink-100/60 hover:to-transparent dark:hover:from-pink-900/50 dark:hover:via-pink-900/30 dark:hover:to-transparent',
      textColor: 'text-pink-700 dark:text-pink-300',
      borderColor: 'border-pink-200/60 dark:border-pink-800/40',
      gradient: 'bg-gradient-to-r from-pink-500/10 to-pink-400/10',
      shadow: 'shadow-pink-500/10 dark:shadow-pink-500/20',
      glow: 'shadow-[0_0_12px_rgba(236,72,153,0.15)] dark:shadow-[0_0_12px_rgba(236,72,153,0.25)]'
    },
    areas: {
      parceiros: {
        id: 'parceiros',
        name: 'Parceiros',
        description: 'Gestão de parceiros',
        modules: [], // Módulo simples
        icon: Handshake
      },
      indicacoes: {
        id: 'indicacoes',
        name: 'Indicações',
        description: 'Gestão de indicações',
        modules: [], // Módulo simples
        icon: Gift
      }
    }
  },
  sistema: {
    id: 'sistema',
    name: 'Sistema',
    description: 'Sistema Core e Infraestrutura',
    icon: Settings,
    theme: {
      color: 'text-slate-600 dark:text-slate-400',
      bgColor: 'bg-gradient-to-r from-slate-50/60 via-slate-50/40 to-transparent dark:from-slate-950/40 dark:via-slate-950/20 dark:to-transparent',
      hoverBg: 'hover:from-slate-100/80 hover:via-slate-100/60 hover:to-transparent dark:hover:from-slate-900/50 dark:hover:via-slate-900/30 dark:hover:to-transparent',
      textColor: 'text-slate-700 dark:text-slate-300',
      borderColor: 'border-slate-200/60 dark:border-slate-800/40',
      gradient: 'bg-gradient-to-r from-slate-500/10 to-slate-400/10',
      shadow: 'shadow-slate-500/10 dark:shadow-slate-500/20',
      glow: 'shadow-[0_0_12px_rgba(100,116,139,0.15)] dark:shadow-[0_0_12px_rgba(100,116,139,0.25)]'
    },
    areas: {
      home: {
        id: 'home',
        name: 'Home',
        description: 'Página inicial',
        modules: [],
        icon: Circle
      },
      configuracoes: {
        id: 'configuracoes',
        name: 'Configurações',
        description: 'Configurações do sistema',
        modules: [],
        icon: Settings
      },
      sistema: {
        id: 'sistema',
        name: 'Sistema',
        description: 'Configurações de infraestrutura',
        modules: [],
        icon: Settings
      },
      integracoes: {
        id: 'integracoes',
        name: 'Integrações',
        description: 'Integrações externas',
        modules: [],
        icon: Zap
      },
      relatorios: {
        id: 'relatorios',
        name: 'Relatórios',
        description: 'Relatórios e análises',
        modules: [],
        icon: FileText
      },
      outros: {
        id: 'outros',
        name: 'Outros',
        description: 'Outras áreas',
        modules: [],
        icon: MoreHorizontal
      }
    }
  }
};

/**
 * Helper: Obter configuração de um sistema
 */
export function getSystem(systemId: SystemType): SystemConfig | undefined {
  return SYSTEMS[systemId];
}

/**
 * Helper: Obter configuração de uma área dentro de um sistema
 */
export function getArea(systemId: SystemType, areaId: string): AreaConfig | undefined {
  return SYSTEMS[systemId]?.areas[areaId];
}

/**
 * Helper: Obter sistema de um módulo (busca em todos os sistemas)
 */
export function getSystemForModule(moduleId: string): SystemType | undefined {
  for (const [systemId, system] of Object.entries(SYSTEMS)) {
    for (const area of Object.values(system.areas)) {
      if (area.modules.includes(moduleId) || area.id === moduleId) {
        return systemId as SystemType;
      }
    }
  }
  return undefined;
}

/**
 * Helper: Obter área de um módulo (busca em todos os sistemas)
 */
export function getAreaForModule(moduleId: string): { system: SystemType; area: AreaConfig } | undefined {
  for (const [systemId, system] of Object.entries(SYSTEMS)) {
    for (const [areaId, area] of Object.entries(system.areas)) {
      if (area.modules.includes(moduleId) || area.id === moduleId) {
        return {
          system: systemId as SystemType,
          area
        };
      }
    }
  }
  return undefined;
}

/**
 * Helper: Listar todos os módulos de um sistema
 */
export function getModulesForSystem(systemId: SystemType): string[] {
  const system = SYSTEMS[systemId];
  if (!system) return [];
  
  const modules: string[] = [];
  for (const area of Object.values(system.areas)) {
    if (area.modules.length > 0) {
      modules.push(...area.modules);
    } else {
      // Se não tem submódulos, a própria área é o módulo
      modules.push(area.id);
    }
  }
  return modules;
}

/**
 * Helper: Listar todas as áreas de um sistema
 */
export function getAreasForSystem(systemId: SystemType): AreaConfig[] {
  return Object.values(SYSTEMS[systemId]?.areas || {});
}

/**
 * Helper: Verificar se um módulo é supermódulo
 */
export function isSupermodule(moduleId: string): boolean {
  const areaInfo = getAreaForModule(moduleId);
  return areaInfo?.area.isSupermodule || false;
}

/**
 * Helper: Obter submódulos de um módulo
 */
export function getSubmodules(moduleId: string): string[] {
  const areaInfo = getAreaForModule(moduleId);
  return areaInfo?.area.modules || [];
}




