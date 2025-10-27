/**
 * 🔗 INTEGRAÇÃO COM SISTEMA DE MENU REAL
 * 
 * @description Conecta o sistema de debug com a estrutura real do menu da aplicação
 * @location src/modules/debug-control/utils/menuIntegration.ts
 */

import type { ContentMenuItem } from '@/core/modules/page-system';
import type { AutoDebugMapping, LogContextFilter } from '../types/logControl';

/**
 * 🎯 INTEGRADOR DE MENU REAL
 * 
 * Este sistema se conecta com a estrutura real do menu da aplicação
 * e gera automaticamente contextos de debug baseados na hierarquia real
 */
export class RealMenuIntegrator {
  
  /**
   * 🔍 Analisa a estrutura real do menu da aplicação
   */
  static analyzeRealMenu(menuItems: ContentMenuItem[]): {
    structure: MenuStructure;
    debugMappings: AutoDebugMapping[];
    debugContexts: LogContextFilter[];
  } {
    const structure = this.buildMenuStructure(menuItems);
    const debugMappings = this.generateDebugMappings(structure);
    const debugContexts = this.convertToDebugContexts(debugMappings);
    
    return {
      structure,
      debugMappings,
      debugContexts
    };
  }
  
  /**
   * 🏗️ Constrói estrutura hierárquica do menu
   */
  private static buildMenuStructure(menuItems: ContentMenuItem[]): MenuStructure {
    const structure: MenuStructure = {
      root: [],
      byPath: new Map(),
      byType: new Map(),
      byDepth: new Map()
    };
    
    this.processMenuItems(menuItems, '', 0, structure);
    
    return structure;
  }
  
  /**
   * 🔄 Processa itens do menu recursivamente
   */
  private static processMenuItems(
    items: ContentMenuItem[],
    parentPath: string,
    depth: number,
    structure: MenuStructure
  ) {
    for (const item of items) {
      const currentPath = parentPath ? `${parentPath}.${item.id}` : item.id;
      
      // Adiciona à estrutura
      structure.root.push({
        id: item.id,
        path: currentPath,
        depth,
        type: this.detectItemType(item),
        hasChildren: !!(item.children && item.children.length > 0),
        metadata: {
          label: item.label,
          description: item.description,
          icon: item.icon,
          component: item.component.name,
          badge: item.badge
        }
      });
      
      // Mapeia por caminho
      structure.byPath.set(currentPath, item);
      
      // Mapeia por tipo
      const type = this.detectItemType(item);
      if (!structure.byType.has(type)) {
        structure.byType.set(type, []);
      }
      structure.byType.get(type)!.push(item);
      
      // Mapeia por profundidade
      if (!structure.byDepth.has(depth)) {
        structure.byDepth.set(depth, []);
      }
      structure.byDepth.get(depth)!.push(item);
      
      // Processa filhos recursivamente
      if (item.children && item.children.length > 0) {
        this.processMenuItems(item.children, currentPath, depth + 1, structure);
      }
    }
  }
  
  /**
   * 🔍 Detecta o tipo de item do menu
   */
  private static detectItemType(item: ContentMenuItem): MenuItemType {
    const { id, label, description, component } = item;
    
    // Análise baseada em padrões
    if (this.isIntegration(id, label, description)) return 'integration';
    if (this.isSubsystem(id, label, description)) return 'subsystem';
    if (this.isFeature(id, label, description)) return 'feature';
    if (this.isPage(id, label, description)) return 'page';
    
    // Padrão
    return 'page';
  }
  
  /**
   * 🔍 Verifica se é uma integração
   */
  private static isIntegration(id: string, label: string, description?: string): boolean {
    const integrationKeywords = [
      'api', 'integration', 'whatsapp', 'evolution', 'webhook', 'connector',
      'integração', 'conexão', 'chave', 'token', 'endpoint', 'webhook',
      'oauth', 'jwt', 'authentication', 'authorization'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return integrationKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🏗️ Verifica se é um subsistema
   */
  private static isSubsystem(id: string, label: string, description?: string): boolean {
    const subsystemKeywords = [
      'sistema', 'core', 'engine', 'framework', 'platform', 'infrastructure',
      'gestão', 'admin', 'configuração', 'settings', 'administração',
      'backoffice', 'dashboard', 'painel', 'controle'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return subsystemKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * ⚡ Verifica se é uma funcionalidade
   */
  private static isFeature(id: string, label: string, description?: string): boolean {
    const featureKeywords = [
      'feature', 'funcionalidade', 'módulo', 'componente', 'ferramenta',
      'relatório', 'análise', 'métrica', 'estatística', 'gráfico',
      'tabela', 'lista', 'formulário', 'cadastro', 'edição'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return featureKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 📄 Verifica se é uma página
   */
  private static isPage(id: string, label: string, description?: string): boolean {
    const pageKeywords = [
      'página', 'page', 'view', 'tela', 'interface', 'layout',
      'conteúdo', 'dados', 'informação', 'visualização'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return pageKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🎛️ Gera mapeamentos de debug baseados na estrutura
   */
  private static generateDebugMappings(structure: MenuStructure): AutoDebugMapping[] {
    const mappings: AutoDebugMapping[] = [];
    
    for (const item of structure.root) {
      const mapping = this.createDebugMapping(item);
      mappings.push(mapping);
    }
    
    return mappings;
  }
  
  /**
   * 🎯 Cria mapeamento de debug para um item
   */
  private static createDebugMapping(item: MenuStructureItem): AutoDebugMapping {
    const debugControls = this.mapDebugControlsByType(item.type, item.depth, item.hasChildren);
    const rules = this.generateMappingRules(item.type, item.hasChildren);
    
    return {
      id: `${item.id}_auto`,
      menuPath: item.path,
      depth: item.depth,
      type: item.type,
      autoCategories: debugControls.categories,
      autoSubcategories: debugControls.subcategories,
      autoThirdLevel: debugControls.thirdLevel,
      mappingRules: rules
    };
  }
  
  /**
   * 🎛️ Mapeia controles de debug por tipo
   */
  private static mapDebugControlsByType(
    type: MenuItemType,
    depth: number,
    hasChildren: boolean
  ) {
    const controls = {
      categories: [] as string[],
      subcategories: [] as string[],
      thirdLevel: [] as string[]
    };
    
    // Controles base por profundidade
    if (depth === 0) {
      controls.categories.push('messageDebugEnabled', 'conversationDebugEnabled');
    } else if (depth === 1) {
      controls.categories.push('messageDebugEnabled');
      controls.subcategories.push('apiCallsEnabled', 'apiResponsesEnabled');
    } else {
      controls.categories.push('messageDebugEnabled');
      controls.subcategories.push('apiCallsEnabled');
    }
    
    // Controles por tipo
    switch (type) {
      case 'integration':
        controls.categories.push('messageDebugEnabled', 'realtimeDebugEnabled');
        controls.subcategories.push('audioSendEnabled', 'audioConversionEnabled');
        controls.thirdLevel.push('audioSendValidationEnabled', 'audioConversionDetectionEnabled');
        break;
        
      case 'subsystem':
        controls.categories.push('coreDebugEnabled');
        controls.subcategories.push('viteConnectionEnabled', 'authStateEnabled');
        break;
        
      case 'feature':
        controls.categories.push('performanceDebugEnabled');
        controls.subcategories.push('mediaLoadingEnabled', 'cacheOperationsEnabled');
        controls.thirdLevel.push('mediaImageLoadingEnabled', 'cacheHitMissEnabled');
        break;
        
      case 'page':
      default:
        controls.categories.push('messageDebugEnabled');
        controls.subcategories.push('apiCallsEnabled');
        break;
    }
    
    // Controles para itens com filhos
    if (hasChildren) {
      controls.categories.push('conversationDebugEnabled');
      controls.subcategories.push('conversationSelectionEnabled', 'websocketEventsEnabled');
      controls.thirdLevel.push('conversationClickEnabled', 'websocketConnectionEnabled');
    }
    
    return controls;
  }
  
  /**
   * 📋 Gera regras de mapeamento
   */
  private static generateMappingRules(type: MenuItemType, hasChildren: boolean) {
    const rules = [];
    
    // Regra base
    rules.push({
      condition: 'always' as const,
      addCategories: ['messageDebugEnabled'],
      addSubcategories: ['apiCallsEnabled'],
      addThirdLevel: ['apiCallsDetailsEnabled'],
      priority: 1
    });
    
    // Regra para itens com filhos
    if (hasChildren) {
      rules.push({
        condition: 'whenHasChildren' as const,
        addCategories: ['conversationDebugEnabled'],
        addSubcategories: ['conversationSelectionEnabled', 'websocketEventsEnabled'],
        addThirdLevel: ['conversationClickEnabled', 'websocketConnectionEnabled'],
        priority: 2
      });
    }
    
    // Regra por tipo
    if (type === 'integration') {
      rules.push({
        condition: 'whenIsIntegration' as const,
        addCategories: ['messageDebugEnabled', 'realtimeDebugEnabled'],
        addSubcategories: ['audioSendEnabled', 'audioConversionEnabled'],
        addThirdLevel: ['audioSendValidationEnabled', 'audioConversionDetectionEnabled'],
        priority: 3
      });
    }
    
    return rules;
  }
  
  /**
   * 🔄 Converte mapeamentos para contextos de debug
   */
  private static convertToDebugContexts(mappings: AutoDebugMapping[]): LogContextFilter[] {
    return mappings.map(mapping => ({
      id: mapping.id,
      name: this.extractNameFromPath(mapping.menuPath),
      description: `Contexto automático para ${mapping.menuPath}`,
      icon: this.getIconForType(mapping.type),
      pages: [mapping.menuPath],
      relevantCategories: mapping.autoCategories,
      relevantSubcategories: mapping.autoSubcategories,
      relevantThirdLevel: mapping.autoThirdLevel
    }));
  }
  
  /**
   * 📝 Extrai nome legível do caminho
   */
  private static extractNameFromPath(menuPath: string): string {
    return menuPath
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' → ');
  }
  
  /**
   * 🎨 Obtém ícone por tipo
   */
  private static getIconForType(type: MenuItemType): string {
    const icons = {
      'page': '📄',
      'integration': '🔗',
      'feature': '⚡',
      'subsystem': '🏗️'
    };
    
    return icons[type] || '📄';
  }
}

// ============================================================================
// TIPOS DE ESTRUTURA DO MENU
// ============================================================================

export type MenuItemType = 'page' | 'integration' | 'feature' | 'subsystem';

export interface MenuStructureItem {
  id: string;
  path: string;
  depth: number;
  type: MenuItemType;
  hasChildren: boolean;
  metadata: {
    label: string;
    description?: string;
    icon?: React.ReactNode;
    component: string;
    badge?: string | number;
  };
}

export interface MenuStructure {
  root: MenuStructureItem[];
  byPath: Map<string, ContentMenuItem>;
  byType: Map<MenuItemType, ContentMenuItem[]>;
  byDepth: Map<number, ContentMenuItem[]>;
}

// ============================================================================
// INSTÂNCIA GLOBAL
// ============================================================================

export const realMenuIntegrator = new RealMenuIntegrator();
