/**
 * Mapeamento de Sistemas de Gestão → Áreas → Módulos
 * 
 * Define a hierarquia completa do sistema:
 * - Nível 1: Sistemas de Gestão (CRM, ERP, HR, etc.)
 * - Nível 2: Áreas funcionais (Comercial, Financeiro, etc.)
 * - Nível 3: Módulos específicos (CRM, Atendimento, etc.)
 */

import { SystemType } from './types';

// Re-exportar para uso externo
export type { SystemType } from './types';

/**
 * Configuração de uma Área dentro de um Sistema
 */
export interface AreaConfig {
  id: string;
  name: string;
  description?: string;
  modules: string[]; // IDs dos módulos nesta área
  isSupermodule?: boolean; // Se a área agrupa submódulos
}

/**
 * Configuração de um Sistema de Gestão
 */
export interface SystemConfig {
  id: SystemType;
  name: string;
  description: string;
  areas: Record<string, AreaConfig>; // Áreas dentro deste sistema
}

/**
 * Mapeamento completo de todos os Sistemas de Gestão
 */
export const SYSTEMS: Record<SystemType, SystemConfig> = {
  crm: {
    id: 'crm',
    name: 'CRM',
    description: 'Customer Relationship Management - Gestão de relacionamento com clientes',
    areas: {
      comercial: {
        id: 'comercial',
        name: 'Comercial',
        description: 'Gestão comercial e vendas',
        modules: ['crm', 'atendimento', 'vendas', 'disparo', 'indicadores'],
        isSupermodule: true
      },
      'pos-venda': {
        id: 'pos-venda',
        name: 'Pós-venda',
        description: 'Gestão de pós-venda e suporte',
        modules: ['nps', 'suporte', 'garantias']
      }
    }
  },
  
  erp: {
    id: 'erp',
    name: 'ERP',
    description: 'Enterprise Resource Planning - Planejamento de recursos empresariais',
    areas: {
      financeiro: {
        id: 'financeiro',
        name: 'Financeiro',
        description: 'Gestão financeira',
        modules: ['fluxo-caixa', 'contas-pagar', 'contas-receber', 'dre']
      },
      producao: {
        id: 'producao',
        name: 'Produção',
        description: 'Gestão de produção',
        modules: ['controle', 'qualidade', 'cronograma', 'recursos']
      },
      estoque: {
        id: 'estoque',
        name: 'Estoque',
        description: 'Gestão de estoque',
        modules: ['inventario', 'alertas', 'movimentacoes', 'relatorios']
      },
      logistica: {
        id: 'logistica',
        name: 'Logística',
        description: 'Gestão logística',
        modules: ['rotas', 'rastreamento', 'frota', 'custos']
      },
      fornecedores: {
        id: 'fornecedores',
        name: 'Fornecedores',
        description: 'Gestão de fornecedores',
        modules: ['cadastro', 'cotacoes', 'pedidos', 'avaliacao']
      }
    }
  },
  
  hr: {
    id: 'hr',
    name: 'HR',
    description: 'Human Resources - Recursos Humanos',
    areas: {
      rh: {
        id: 'rh',
        name: 'Recursos Humanos',
        description: 'Gestão de pessoas',
        modules: ['funcionarios', 'ponto', 'folha', 'treinamentos']
      }
    }
  },
  
  marketing: {
    id: 'marketing',
    name: 'Marketing',
    description: 'Marketing e campanhas',
    areas: {
      marketing: {
        id: 'marketing',
        name: 'Marketing',
        description: 'Gestão de marketing',
        modules: ['google-ads', 'meta-ads', 'analytics', 'landing-pages']
      }
    }
  },
  
  gestao: {
    id: 'gestao',
    name: 'Gestão',
    description: 'Gestão empresarial e estratégica',
    areas: {
      'gestao-interna': {
        id: 'gestao-interna',
        name: 'Gestão Interna',
        description: 'Gestão interna da empresa',
        modules: ['reunioes', 'atas', 'plano-acao', 'relatorios-ia']
      },
      planejamento: {
        id: 'planejamento',
        name: 'Planejamento',
        description: 'Planejamento estratégico',
        modules: ['orcamento', 'okrs']
      },
      gestao: {
        id: 'gestao',
        name: 'Gestão',
        description: 'Gestão geral',
        modules: [] // Módulo simples
      }
    }
  },
  
  precificacao: {
    id: 'precificacao',
    name: 'Precificação',
    description: 'Sistemas de precificação',
    areas: {
      'precificacao-madeiras': {
        id: 'precificacao-madeiras',
        name: 'Precificação Madeiras',
        description: 'Precificação para madeiras',
        modules: [] // Módulo simples
      },
      'precificacao-moveis': {
        id: 'precificacao-moveis',
        name: 'Precificação Móveis',
        description: 'Precificação para móveis',
        modules: [] // Módulo simples
      }
    }
  },
  
  parcerias: {
    id: 'parcerias',
    name: 'Parcerias',
    description: 'Gestão de parcerias e indicações',
    areas: {
      parceiros: {
        id: 'parceiros',
        name: 'Parceiros',
        description: 'Gestão de parceiros',
        modules: [] // Módulo simples
      },
      indicacoes: {
        id: 'indicacoes',
        name: 'Indicações',
        description: 'Gestão de indicações',
        modules: [] // Módulo simples
      }
    }
  },
  sistema: {
    id: 'sistema',
    name: 'Sistema',
    description: 'Sistema Core e Infraestrutura',
    areas: {
      home: {
        id: 'home',
        name: 'Home',
        description: 'Página inicial',
        modules: []
      },
      configuracoes: {
        id: 'configuracoes',
        name: 'Configurações',
        description: 'Configurações do sistema',
        modules: []
      },
      sistema: {
        id: 'sistema',
        name: 'Sistema',
        description: 'Configurações de infraestrutura',
        modules: []
      },
      integracoes: {
        id: 'integracoes',
        name: 'Integrações',
        description: 'Integrações externas',
        modules: []
      },
      relatorios: {
        id: 'relatorios',
        name: 'Relatórios',
        description: 'Relatórios e análises',
        modules: []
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




