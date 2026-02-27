/**
 * 🔗 INTEGRAÇÃO REAL COM SISTEMA DE MENU DA APLICAÇÃO
 * 
 * @description Conecta o sistema de debug com a estrutura real do menu da aplicação
 * @location src/modules/debug-control/utils/realMenuIntegration.ts
 */

import type { ContentMenuItem } from '@/core/modules/page-system';
import type { AutoDebugMapping, LogContextFilter } from '../types/logControl';

/**
 * 🎯 INTEGRADOR REAL DE MENU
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
   * 🔍 Detecta o tipo de item do menu baseado em análise inteligente
   */
  private static detectItemType(item: ContentMenuItem): MenuItemType {
    const { id, label, description, component } = item;
    
    // Análise baseada em padrões e nomes de componentes
    if (this.isIntegration(id, label, description, component)) return 'integration';
    if (this.isSubsystem(id, label, description, component)) return 'subsystem';
    if (this.isFeature(id, label, description, component)) return 'feature';
    if (this.isPage(id, label, description, component)) return 'page';
    
    // Padrão
    return 'page';
  }
  
  /**
   * 🔍 Verifica se é uma integração
   */
  private static isIntegration(
    id: string, 
    label: string, 
    description?: string, 
    component?: React.ComponentType<unknown>
  ): boolean {
    const integrationKeywords = [
      'api', 'integration', 'whatsapp', 'evolution', 'webhook', 'connector',
      'integração', 'conexão', 'chave', 'token', 'endpoint', 'webhook',
      'oauth', 'jwt', 'authentication', 'authorization', 'external',
      'third-party', 'service', 'provider', 'connector', 'bridge'
    ];
    
    const componentName = component?.name || '';
    const text = `${id} ${label} ${description || ''} ${componentName}`.toLowerCase();
    
    return integrationKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🏗️ Verifica se é um subsistema
   */
  private static isSubsystem(
    id: string, 
    label: string, 
    description?: string, 
    component?: React.ComponentType<unknown>
  ): boolean {
    const subsystemKeywords = [
      'sistema', 'core', 'engine', 'framework', 'platform', 'infrastructure',
      'gestão', 'admin', 'configuração', 'settings', 'administração',
      'backoffice', 'dashboard', 'painel', 'controle', 'management',
      'system', 'core', 'engine', 'platform', 'infrastructure'
    ];
    
    const componentName = component?.name || '';
    const text = `${id} ${label} ${description || ''} ${componentName}`.toLowerCase();
    
    return subsystemKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * ⚡ Verifica se é uma funcionalidade
   */
  private static isFeature(
    id: string, 
    label: string, 
    description?: string, 
    component?: React.ComponentType<unknown>
  ): boolean {
    const featureKeywords = [
      'feature', 'funcionalidade', 'módulo', 'componente', 'ferramenta',
      'relatório', 'análise', 'métrica', 'estatística', 'gráfico',
      'tabela', 'lista', 'formulário', 'cadastro', 'edição',
      'report', 'analytics', 'chart', 'table', 'form', 'crud'
    ];
    
    const componentName = component?.name || '';
    const text = `${id} ${label} ${description || ''} ${componentName}`.toLowerCase();
    
    return featureKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 📄 Verifica se é uma página
   */
  private static isPage(
    id: string, 
    label: string, 
    description?: string, 
    component?: React.ComponentType<unknown>
  ): boolean {
    const pageKeywords = [
      'página', 'page', 'view', 'tela', 'interface', 'layout',
      'conteúdo', 'dados', 'informação', 'visualização',
      'screen', 'view', 'interface', 'layout', 'content'
    ];
    
    const componentName = component?.name || '';
    const text = `${id} ${label} ${description || ''} ${componentName}`.toLowerCase();
    
    return pageKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🎛️ Gera mapeamentos de debug baseados na estrutura real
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
   * 🎯 Cria mapeamento de debug para um item real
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
   * 🎛️ Mapeia controles de debug por tipo e profundidade real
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
      // Nível raiz - sempre tem controles básicos
      controls.categories.push('messageDebugEnabled', 'conversationDebugEnabled');
      controls.subcategories.push('apiCallsEnabled', 'apiResponsesEnabled');
      controls.thirdLevel.push('apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled');
    } else if (depth === 1) {
      // Primeiro nível - controles intermediários
      controls.categories.push('messageDebugEnabled');
      controls.subcategories.push('apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled');
      controls.thirdLevel.push('apiCallsDetailsEnabled', 'cacheHitMissEnabled');
    } else if (depth === 2) {
      // Segundo nível - controles específicos
      controls.categories.push('messageDebugEnabled');
      controls.subcategories.push('apiCallsEnabled', 'websocketEventsEnabled');
      controls.thirdLevel.push('apiCallsDetailsEnabled', 'websocketConnectionEnabled');
    } else {
      // Níveis mais profundos - controles básicos
      controls.categories.push('messageDebugEnabled');
      controls.subcategories.push('apiCallsEnabled');
    }
    
    // Controles por tipo específico
    switch (type) {
      case 'integration':
        controls.categories.push('messageDebugEnabled', 'realtimeDebugEnabled');
        controls.subcategories.push('audioSendEnabled', 'audioConversionEnabled', 'websocketEventsEnabled');
        controls.thirdLevel.push('audioSendValidationEnabled', 'audioConversionDetectionEnabled', 'websocketConnectionEnabled');
        break;
        
      case 'subsystem':
        controls.categories.push('coreDebugEnabled', 'performanceDebugEnabled');
        controls.subcategories.push('viteConnectionEnabled', 'authStateEnabled', 'cacheOperationsEnabled');
        controls.thirdLevel.push('viteConnectionEnabled', 'authStateEnabled', 'cacheHitMissEnabled');
        break;
        
      case 'feature':
        controls.categories.push('performanceDebugEnabled', 'businessDebugEnabled');
        controls.subcategories.push('mediaLoadingEnabled', 'cacheOperationsEnabled', 'dealContextEnabled');
        controls.thirdLevel.push('mediaImageLoadingEnabled', 'cacheHitMissEnabled', 'dealContextEnabled');
        break;
        
      case 'page':
      default:
        controls.categories.push('messageDebugEnabled');
        controls.subcategories.push('apiCallsEnabled', 'conversationSelectionEnabled');
        controls.thirdLevel.push('apiCallsDetailsEnabled', 'conversationClickEnabled');
        break;
    }
    
    // Controles para itens com filhos (navegação)
    if (hasChildren) {
      controls.categories.push('conversationDebugEnabled');
      controls.subcategories.push('conversationSelectionEnabled', 'websocketEventsEnabled');
      controls.thirdLevel.push('conversationClickEnabled', 'websocketConnectionEnabled');
    }
    
    return controls;
  }
  
  /**
   * 📋 Gera regras de mapeamento inteligentes
   */
  private static generateMappingRules(type: MenuItemType, hasChildren: boolean) {
    const rules = [];
    
    // Regra base sempre aplicada
    rules.push({
      condition: 'always' as const,
      addCategories: ['messageDebugEnabled'],
      addSubcategories: ['apiCallsEnabled'],
      addThirdLevel: ['apiCallsDetailsEnabled'],
      priority: 1
    });
    
    // Regra para itens com filhos (navegação)
    if (hasChildren) {
      rules.push({
        condition: 'whenHasChildren' as const,
        addCategories: ['conversationDebugEnabled'],
        addSubcategories: ['conversationSelectionEnabled', 'websocketEventsEnabled'],
        addThirdLevel: ['conversationClickEnabled', 'websocketConnectionEnabled'],
        priority: 2
      });
    }
    
    // Regra por tipo específico
    switch (type) {
      case 'integration':
        rules.push({
          condition: 'whenIsIntegration' as const,
          addCategories: ['messageDebugEnabled', 'realtimeDebugEnabled'],
          addSubcategories: ['audioSendEnabled', 'audioConversionEnabled', 'websocketEventsEnabled'],
          addThirdLevel: ['audioSendValidationEnabled', 'audioConversionDetectionEnabled', 'websocketConnectionEnabled'],
          priority: 3
        });
        break;
        
      case 'subsystem':
        rules.push({
          condition: 'whenIsSubsystem' as const,
          addCategories: ['coreDebugEnabled', 'performanceDebugEnabled'],
          addSubcategories: ['viteConnectionEnabled', 'authStateEnabled', 'cacheOperationsEnabled'],
          addThirdLevel: ['viteConnectionEnabled', 'authStateEnabled', 'cacheHitMissEnabled'],
          priority: 3
        });
        break;
        
      case 'feature':
        rules.push({
          condition: 'whenIsFeature' as const,
          addCategories: ['performanceDebugEnabled', 'businessDebugEnabled'],
          addSubcategories: ['mediaLoadingEnabled', 'cacheOperationsEnabled', 'dealContextEnabled'],
          addThirdLevel: ['mediaImageLoadingEnabled', 'cacheHitMissEnabled', 'dealContextEnabled'],
          priority: 3
        });
        break;
    }
    
    return rules;
  }
  
  /**
   * 🔄 Converte mapeamentos para contextos de debug reais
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
   * 📝 Extrai nome legível do caminho do menu
   */
  private static extractNameFromPath(menuPath: string): string {
    return menuPath
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' → ');
  }
  
  /**
   * 🎨 Obtém ícone baseado no tipo detectado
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
// TIPOS DE ESTRUTURA DO MENU REAL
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
