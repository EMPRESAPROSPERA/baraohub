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
  palette: {
    primary: string;
    secondary: string;
    textMain: string;
    textMainDark: string;
    textSecondary: string;
    textIcon: string;
    bgGradient: string;
    bgGradientDark: string;
    iconBgGradient: string;
    borderColor: string;
    borderColorDark: string;
  };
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
      hoverBg: 'hover:from-blue-50/60 hover:via-blue-50/40 hover:to-transparent dark:hover:from-blue-950/40 dark:hover:via-blue-950/20 dark:hover:to-transparent',
      textColor: 'text-blue-700 dark:text-blue-300',
      borderColor: 'border-blue-200/60 dark:border-blue-800/40',
      gradient: 'bg-gradient-to-r from-blue-500/10 to-blue-400/10',
      shadow: 'shadow-blue-500/10 dark:shadow-blue-500/20',
      glow: 'shadow-[0_0_12px_rgba(37,99,235,0.15)] dark:shadow-[0_0_12px_rgba(37,99,235,0.25)]',
      palette: {
        primary: '#2563eb', // blue-600
        secondary: '#3b82f6', // blue-500
        textMain: '#1d4ed8', // blue-700
        textMainDark: '#93c5fd', // blue-300
        textSecondary: '#60a5fa', // blue-400 (icon dark)
        textIcon: '#2563eb', // blue-600
        bgGradient: 'linear-gradient(to right, rgba(239, 246, 255, 0.6), rgba(239, 246, 255, 0.4), transparent)', // blue-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(23, 37, 84, 0.4), rgba(23, 37, 84, 0.2), transparent)', // blue-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(59, 130, 246, 0.1), rgba(96, 165, 250, 0.1))', // blue-500/10 -> 400/10
        borderColor: 'rgba(191, 219, 254, 0.6)', // blue-200/60
        borderColorDark: 'rgba(30, 58, 138, 0.4)', // blue-800/40
      }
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
      hoverBg: 'hover:from-purple-50/60 hover:via-purple-50/40 hover:to-transparent dark:hover:from-purple-950/40 dark:hover:via-purple-950/20 dark:hover:to-transparent',
      textColor: 'text-purple-700 dark:text-purple-300',
      borderColor: 'border-purple-200/60 dark:border-purple-800/40',
      gradient: 'bg-gradient-to-r from-purple-500/10 to-purple-400/10',
      shadow: 'shadow-purple-500/10 dark:shadow-purple-500/20',
      glow: 'shadow-[0_0_12px_rgba(147,51,234,0.15)] dark:shadow-[0_0_12px_rgba(147,51,234,0.25)]',
      palette: {
        primary: '#9333ea', // purple-600
        secondary: '#a855f7', // purple-500
        textMain: '#7e22ce', // purple-700
        textMainDark: '#d8b4fe', // purple-300
        textSecondary: '#c084fc', // purple-400
        textIcon: '#9333ea', // purple-600
        bgGradient: 'linear-gradient(to right, rgba(250, 245, 255, 0.6), rgba(250, 245, 255, 0.4), transparent)', // purple-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(59, 7, 100, 0.4), rgba(59, 7, 100, 0.2), transparent)', // purple-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(168, 85, 247, 0.1), rgba(192, 132, 252, 0.1))', // purple-500/10
        borderColor: 'rgba(233, 213, 255, 0.6)', // purple-200/60
        borderColorDark: 'rgba(107, 33, 168, 0.4)', // purple-800/40
      }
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
      hoverBg: 'hover:from-green-50/60 hover:via-green-50/40 hover:to-transparent dark:hover:from-green-950/40 dark:hover:via-green-950/20 dark:hover:to-transparent',
      textColor: 'text-green-700 dark:text-green-300',
      borderColor: 'border-green-200/60 dark:border-green-800/40',
      gradient: 'bg-gradient-to-r from-green-500/10 to-green-400/10',
      shadow: 'shadow-green-500/10 dark:shadow-green-500/20',
      glow: 'shadow-[0_0_12px_rgba(22,163,74,0.15)] dark:shadow-[0_0_12px_rgba(22,163,74,0.25)]',
      palette: {
        primary: '#16a34a', // green-600
        secondary: '#22c55e', // green-500
        textMain: '#15803d', // green-700
        textMainDark: '#86efac', // green-300
        textSecondary: '#4ade80', // green-400
        textIcon: '#16a34a', // green-600
        bgGradient: 'linear-gradient(to right, rgba(240, 253, 244, 0.6), rgba(240, 253, 244, 0.4), transparent)', // green-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(5, 46, 22, 0.4), rgba(5, 46, 22, 0.2), transparent)', // green-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(34, 197, 94, 0.1), rgba(74, 222, 128, 0.1))',
        borderColor: 'rgba(187, 247, 208, 0.6)', // green-200/60
        borderColorDark: 'rgba(22, 101, 52, 0.4)', // green-800/40
      }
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
      hoverBg: 'hover:from-orange-50/60 hover:via-orange-50/40 hover:to-transparent dark:hover:from-orange-950/40 dark:hover:via-orange-950/20 dark:hover:to-transparent',
      textColor: 'text-orange-700 dark:text-orange-300',
      borderColor: 'border-orange-200/60 dark:border-orange-800/40',
      gradient: 'bg-gradient-to-r from-orange-500/10 to-orange-400/10',
      shadow: 'shadow-orange-500/10 dark:shadow-orange-500/20',
      glow: 'shadow-[0_0_12px_rgba(234,88,12,0.15)] dark:shadow-[0_0_12px_rgba(234,88,12,0.25)]',
      palette: {
        primary: '#ea580c', // orange-600
        secondary: '#f97316', // orange-500
        textMain: '#c2410c', // orange-700
        textMainDark: '#fdba74', // orange-300
        textSecondary: '#fb923c', // orange-400
        textIcon: '#ea580c', // orange-600
        bgGradient: 'linear-gradient(to right, rgba(255, 247, 237, 0.6), rgba(255, 247, 237, 0.4), transparent)', // orange-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(67, 20, 7, 0.4), rgba(67, 20, 7, 0.2), transparent)', // orange-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(249, 115, 22, 0.1), rgba(251, 146, 60, 0.1))',
        borderColor: 'rgba(254, 215, 170, 0.6)', // orange-200/60
        borderColorDark: 'rgba(154, 52, 18, 0.4)', // orange-800/40
      }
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
      hoverBg: 'hover:from-indigo-50/60 hover:via-indigo-50/40 hover:to-transparent dark:hover:from-indigo-950/40 dark:hover:via-indigo-950/20 dark:hover:to-transparent',
      textColor: 'text-indigo-700 dark:text-indigo-300',
      borderColor: 'border-indigo-200/60 dark:border-indigo-800/40',
      gradient: 'bg-gradient-to-r from-indigo-500/10 to-indigo-400/10',
      shadow: 'shadow-indigo-500/10 dark:shadow-indigo-500/20',
      glow: 'shadow-[0_0_12px_rgba(79,70,229,0.15)] dark:shadow-[0_0_12px_rgba(79,70,229,0.25)]',
      palette: {
        primary: '#4f46e5', // indigo-600
        secondary: '#6366f1', // indigo-500
        textMain: '#4338ca', // indigo-700
        textMainDark: '#a5b4fc', // indigo-300
        textSecondary: '#818cf8', // indigo-400
        textIcon: '#4f46e5', // indigo-600
        bgGradient: 'linear-gradient(to right, rgba(238, 242, 255, 0.6), rgba(238, 242, 255, 0.4), transparent)', // indigo-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(30, 27, 75, 0.4), rgba(30, 27, 75, 0.2), transparent)', // indigo-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(99, 102, 241, 0.1), rgba(129, 140, 248, 0.1))',
        borderColor: 'rgba(199, 210, 254, 0.6)', // indigo-200/60
        borderColorDark: 'rgba(55, 48, 163, 0.4)', // indigo-800/40
      }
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
      hoverBg: 'hover:from-cyan-50/60 hover:via-cyan-50/40 hover:to-transparent dark:hover:from-cyan-950/40 dark:hover:via-cyan-950/20 dark:hover:to-transparent',
      textColor: 'text-cyan-700 dark:text-cyan-300',
      borderColor: 'border-cyan-200/60 dark:border-cyan-800/40',
      gradient: 'bg-gradient-to-r from-cyan-500/10 to-cyan-400/10',
      shadow: 'shadow-cyan-500/10 dark:shadow-cyan-500/20',
      glow: 'shadow-[0_0_12px_rgba(8,145,178,0.15)] dark:shadow-[0_0_12px_rgba(8,145,178,0.25)]',
      palette: {
        primary: '#0891b2', // cyan-600
        secondary: '#06b6d4', // cyan-500
        textMain: '#0e7490', // cyan-700
        textMainDark: '#67e8f9', // cyan-300
        textSecondary: '#22d3ee', // cyan-400
        textIcon: '#0891b2', // cyan-600
        bgGradient: 'linear-gradient(to right, rgba(236, 254, 255, 0.6), rgba(236, 254, 255, 0.4), transparent)', // cyan-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(8, 51, 68, 0.4), rgba(8, 51, 68, 0.2), transparent)', // cyan-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(6, 182, 212, 0.1), rgba(34, 211, 238, 0.1))',
        borderColor: 'rgba(165, 243, 252, 0.6)', // cyan-200/60
        borderColorDark: 'rgba(21, 94, 117, 0.4)', // cyan-800/40
      }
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
      hoverBg: 'hover:from-pink-50/60 hover:via-pink-50/40 hover:to-transparent dark:hover:from-pink-950/40 dark:hover:via-pink-950/20 dark:hover:to-transparent',
      textColor: 'text-pink-700 dark:text-pink-300',
      borderColor: 'border-pink-200/60 dark:border-pink-800/40',
      gradient: 'bg-gradient-to-r from-pink-500/10 to-pink-400/10',
      shadow: 'shadow-pink-500/10 dark:shadow-pink-500/20',
      glow: 'shadow-[0_0_12px_rgba(219,39,119,0.15)] dark:shadow-[0_0_12px_rgba(219,39,119,0.25)]',
      palette: {
        primary: '#db2777', // pink-600
        secondary: '#ec4899', // pink-500
        textMain: '#be185d', // pink-700
        textMainDark: '#f9a8d4', // pink-300
        textSecondary: '#f472b6', // pink-400
        textIcon: '#db2777', // pink-600
        bgGradient: 'linear-gradient(to right, rgba(253, 242, 248, 0.6), rgba(253, 242, 248, 0.4), transparent)', // pink-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(80, 7, 36, 0.4), rgba(80, 7, 36, 0.2), transparent)', // pink-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(236, 72, 153, 0.1), rgba(244, 114, 182, 0.1))',
        borderColor: 'rgba(251, 207, 232, 0.6)', // pink-200/60
        borderColorDark: 'rgba(157, 23, 77, 0.4)', // pink-800/40
      }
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
      hoverBg: 'hover:from-slate-50/60 hover:via-slate-50/40 hover:to-transparent dark:hover:from-slate-950/40 dark:hover:via-slate-950/20 dark:hover:to-transparent',
      textColor: 'text-slate-700 dark:text-slate-300',
      borderColor: 'border-slate-200/60 dark:border-slate-800/40',
      gradient: 'bg-gradient-to-r from-slate-500/10 to-slate-400/10',
      shadow: 'shadow-slate-500/10 dark:shadow-slate-500/20',
      glow: 'shadow-[0_0_12px_rgba(71,85,105,0.15)] dark:shadow-[0_0_12px_rgba(71,85,105,0.25)]',
      palette: {
        primary: '#475569', // slate-600
        secondary: '#64748b', // slate-500
        textMain: '#334155', // slate-700
        textMainDark: '#cbd5e1', // slate-300
        textSecondary: '#94a3b8', // slate-400
        textIcon: '#475569', // slate-600
        bgGradient: 'linear-gradient(to right, rgba(248, 250, 252, 0.6), rgba(248, 250, 252, 0.4), transparent)', // slate-50/60
        bgGradientDark: 'linear-gradient(to right, rgba(2, 6, 23, 0.4), rgba(2, 6, 23, 0.2), transparent)', // slate-950/40
        iconBgGradient: 'linear-gradient(to right, rgba(100, 116, 139, 0.1), rgba(148, 163, 184, 0.1))',
        borderColor: 'rgba(226, 232, 240, 0.6)', // slate-200/60
        borderColorDark: 'rgba(30, 41, 59, 0.4)', // slate-800/40
      }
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




