/**
 * 🚀 SISTEMA DE MAPEAMENTO AUTOMÁTICO DE DEBUG
 * 
 * @description Mapeia automaticamente a estrutura do menu para controles de debug
 * @location src/modules/debug-control/utils/autoMapping.ts
 */

import type { 
  AutoDebugMapping, 
  AutoFeatureDetection, 
  DebugMappingRule,
  LogContextFilter 
} from '../types/logControl';

/** Loose shape for menu items flowing through the debug system */
interface DebugMenuItemLike {
  id?: string;
  label?: string;
  description?: string;
  children?: DebugMenuItemLike[];
  component?: unknown;
  path?: string;
  name?: string;
  [key: string]: unknown;
}

/**
 * 🎯 DETECTOR AUTOMÁTICO DE FUNCIONALIDADES
 * 
 * Analisa itens do menu e detecta automaticamente:
 * - Tipo de funcionalidade
 * - Controles de debug necessários
 * - Regras de mapeamento
 */
export class AutoFeatureDetector implements AutoFeatureDetection {
  
  /**
   * 🔍 Detecta automaticamente o tipo de funcionalidade
   */
  detectType(menuItem: DebugMenuItemLike): 'page' | 'integration' | 'feature' | 'subsystem' {
    const { id, label, description, children, component } = menuItem;
    
    // Análise baseada em padrões
    if (this.isIntegration(id, label, description)) return 'integration';
    if (this.isSubsystem(id, label, description)) return 'subsystem';
    if (this.isFeature(id, label, description)) return 'feature';
    
    // Padrão é página
    return 'page';
  }
  
  /**
   * 🎛️ Mapeia automaticamente controles de debug
   */
  mapDebugControls(menuItem: DebugMenuItemLike, depth: number) {
    const type = this.detectType(menuItem);
    const hasChildren = menuItem.children && menuItem.children.length > 0;
    
    // Mapeamento baseado no tipo e profundidade
    const mapping = this.getBaseMapping(type, depth);
    
    // Adiciona controles específicos baseado no conteúdo
    if (hasChildren) {
      mapping.categories.push('conversationDebugEnabled');
      mapping.subcategories.push('conversationSelectionEnabled');
    }
    
    // Adiciona controles baseado no tipo
    if (type === 'integration') {
      mapping.categories.push('messageDebugEnabled');
      mapping.subcategories.push('apiCallsEnabled', 'apiResponsesEnabled');
      mapping.thirdLevel.push('apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled');
    }
    
    if (type === 'subsystem') {
      mapping.categories.push('coreDebugEnabled');
      mapping.subcategories.push('viteConnectionEnabled', 'authStateEnabled');
    }
    
    return mapping;
  }
  
  /**
   * 📋 Gera regras de mapeamento automático
   */
  generateMappingRules(menuItem: DebugMenuItemLike): DebugMappingRule[] {
    const type = this.detectType(menuItem);
    const hasChildren = menuItem.children && menuItem.children.length > 0;
    
    const rules: DebugMappingRule[] = [];
    
    // Regra base sempre aplicada
    rules.push({
      condition: 'always',
      addCategories: ['messageDebugEnabled'],
      addSubcategories: ['apiCallsEnabled'],
      addThirdLevel: ['apiCallsDetailsEnabled'],
      priority: 1
    });
    
    // Regra para itens com filhos
    if (hasChildren) {
      rules.push({
        condition: 'whenHasChildren',
        addCategories: ['conversationDebugEnabled'],
        addSubcategories: ['conversationSelectionEnabled', 'websocketEventsEnabled'],
        addThirdLevel: ['conversationClickEnabled', 'websocketConnectionEnabled'],
        priority: 2
      });
    }
    
    // Regra para integrações
    if (type === 'integration') {
      rules.push({
        condition: 'whenIsIntegration',
        addCategories: ['messageDebugEnabled', 'realtimeDebugEnabled'],
        addSubcategories: ['audioSendEnabled', 'audioConversionEnabled'],
        addThirdLevel: ['audioSendValidationEnabled', 'audioConversionDetectionEnabled'],
        priority: 3
      });
    }
    
    // Regra para funcionalidades
    if (type === 'feature') {
      rules.push({
        condition: 'whenIsFeature',
        addCategories: ['performanceDebugEnabled'],
        addSubcategories: ['mediaLoadingEnabled', 'cacheOperationsEnabled'],
        addThirdLevel: ['mediaImageLoadingEnabled', 'cacheHitMissEnabled'],
        priority: 3
      });
    }
    
    return rules;
  }
  
  /**
   * 🔍 Verifica se é uma integração
   */
  private isIntegration(id: string, label: string, description?: string): boolean {
    const integrationKeywords = [
      'api', 'integration', 'whatsapp', 'evolution', 'webhook', 'connector',
      'integração', 'conexão', 'chave', 'token', 'endpoint'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return integrationKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🏗️ Verifica se é um subsistema
   */
  private isSubsystem(id: string, label: string, description?: string): boolean {
    const subsystemKeywords = [
      'sistema', 'core', 'engine', 'framework', 'platform', 'infrastructure',
      'gestão', 'admin', 'configuração', 'settings'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return subsystemKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * ⚡ Verifica se é uma funcionalidade
   */
  private isFeature(id: string, label: string, description?: string): boolean {
    const featureKeywords = [
      'feature', 'funcionalidade', 'módulo', 'componente', 'ferramenta',
      'relatório', 'dashboard', 'análise', 'métrica'
    ];
    
    const text = `${id} ${label} ${description || ''}`.toLowerCase();
    return featureKeywords.some(keyword => text.includes(keyword));
  }
  
  /**
   * 🗺️ Obtém mapeamento base por tipo e profundidade
   */
  private getBaseMapping(type: string, depth: number) {
    const base = {
      categories: [] as string[],
      subcategories: [] as string[],
      thirdLevel: [] as string[]
    };
    
    // Mapeamento base por profundidade
    if (depth === 0) {
      // Nível raiz
      base.categories.push('messageDebugEnabled', 'conversationDebugEnabled');
    } else if (depth === 1) {
      // Primeiro nível
      base.categories.push('messageDebugEnabled');
      base.subcategories.push('apiCallsEnabled', 'apiResponsesEnabled');
    } else if (depth >= 2) {
      // Níveis mais profundos
      base.categories.push('messageDebugEnabled');
      base.subcategories.push('apiCallsEnabled');
    }
    
    return base;
  }
}

/**
 * 🚀 GERENCIADOR DE MAPEAMENTO AUTOMÁTICO
 * 
 * Coordena todo o processo de mapeamento automático
 */
export class AutoMappingManager {
  private detector: AutoFeatureDetector;
  
  constructor() {
    this.detector = new AutoFeatureDetector();
  }
  
  /**
   * 🔄 Gera mapeamentos automáticos para toda a estrutura do menu
   */
  generateAutoMappings(menuItems: DebugMenuItemLike[]): AutoDebugMapping[] {
    const mappings: AutoDebugMapping[] = [];
    
    this.processMenuItems(menuItems, '', 0, mappings);
    
    return mappings;
  }
  
  /**
   * 🔄 Processa itens do menu recursivamente
   */
  private processMenuItems(
    items: DebugMenuItemLike[], 
    parentPath: string, 
    depth: number, 
    mappings: AutoDebugMapping[]
  ) {
    for (const item of items as DebugMenuItemLike[]) {
      const currentPath = parentPath ? `${parentPath}.${item.id}` : item.id;
      
      // Gera mapeamento para o item atual
      const mapping = this.createMapping(item, currentPath, depth);
      mappings.push(mapping);
      
      // Processa filhos recursivamente
      if (item.children && item.children.length > 0) {
        this.processMenuItems(item.children, currentPath, depth + 1, mappings);
      }
    }
  }
  
  /**
   * 🎯 Cria mapeamento para um item específico
   */
  private createMapping(item: DebugMenuItemLike, menuPath: string, depth: number): AutoDebugMapping {
    const type = this.detector.detectType(item);
    const debugControls = this.detector.mapDebugControls(item, depth);
    const rules = this.detector.generateMappingRules(item);
    
    return {
      id: `${item.id}_auto`,
      menuPath,
      depth,
      type,
      autoCategories: debugControls.categories,
      autoSubcategories: debugControls.subcategories,
      autoThirdLevel: debugControls.thirdLevel,
      mappingRules: rules
    };
  }
  
  /**
   * 🔄 Converte mapeamentos automáticos para contextos de debug
   */
  convertToDebugContexts(mappings: AutoDebugMapping[]): LogContextFilter[] {
    return mappings.map(mapping => ({
      id: mapping.id,
      name: this.extractNameFromPath(mapping.menuPath),
      description: `Mapeamento automático para ${mapping.menuPath}`,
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
  private extractNameFromPath(menuPath: string): string {
    return menuPath
      .split('.')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' → ');
  }
  
  /**
   * 🎨 Obtém ícone baseado no tipo
   */
  private getIconForType(type: string): string {
    const icons = {
      'page': '📄',
      'integration': '🔗',
      'feature': '⚡',
      'subsystem': '🏗️'
    };
    
    return icons[type as keyof typeof icons] || '📄';
  }
}

/**
 * 🚀 INSTÂNCIA GLOBAL DO GERENCIADOR
 */
export const autoMappingManager = new AutoMappingManager();
