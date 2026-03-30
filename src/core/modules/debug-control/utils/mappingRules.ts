/**
 * 🎛️ SISTEMA DE REGRAS PERSONALIZÁVEIS DE MAPEAMENTO
 * 
 * @description Permite criar e gerenciar regras personalizadas para mapeamento de debug
 * @location src/modules/debug-control/utils/mappingRules.ts
 */

import type { AutoDebugMapping, DebugMappingRule } from '../types/logControl';

/** Loose shape for menu items flowing through the debug system */
interface DebugMenuItemLike {
  id?: string;
  label?: string;
  description?: string;
  children?: DebugMenuItemLike[];
  path?: string;
  name?: string;
  conditions?: unknown[];
  actions?: unknown;
  metadata?: Record<string, unknown>;
}

/**
 * 🎯 REGRA DE MAPEAMENTO PERSONALIZÁVEL
 */
export interface CustomMappingRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  priority: number;
  
  // Condições de ativação
  conditions: {
    type: 'exact' | 'pattern' | 'regex' | 'function';
    value: string | RegExp | ((item: unknown) => boolean);
    operator?: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'matches';
  }[];
  
  // Ações de mapeamento
  actions: {
    addCategories: string[];
    addSubcategories: string[];
    addThirdLevel: string[];
    removeCategories?: string[];
    removeSubcategories?: string[];
    removeThirdLevel?: string[];
  };
  
  // Metadados
  metadata: {
    created: Date;
    modified: Date;
    author: string;
    tags: string[];
    version: string;
  };
}

/**
 * 🎛️ GERENCIADOR DE REGRAS PERSONALIZÁVEIS
 */
export class MappingRulesManager {
  private static instance: MappingRulesManager;
  private rules: Map<string, CustomMappingRule> = new Map();
  private ruleEvaluator: RuleEvaluator;
  
  constructor() {
    this.ruleEvaluator = new RuleEvaluator();
    this.loadDefaultRules();
  }
  
  /**
   * 🔍 Singleton pattern
   */
  static getInstance(): MappingRulesManager {
    if (!MappingRulesManager.instance) {
      MappingRulesManager.instance = new MappingRulesManager();
    }
    return MappingRulesManager.instance;
  }
  
  /**
   * 📋 Carrega regras padrão do sistema
   */
  private loadDefaultRules(): void {
    // Regra para integrações WhatsApp
    this.addRule({
      id: 'whatsapp-integration',
      name: 'Integração WhatsApp',
      description: 'Aplica controles específicos para integrações WhatsApp',
      enabled: true,
      priority: 100,
      conditions: [
        {
          type: 'pattern',
          value: 'whatsapp',
          operator: 'contains'
        }
      ],
      actions: {
        addCategories: ['messageDebugEnabled', 'realtimeDebugEnabled'],
        addSubcategories: ['audioSendEnabled', 'audioConversionEnabled', 'websocketEventsEnabled'],
        addThirdLevel: ['audioSendValidationEnabled', 'audioConversionDetectionEnabled', 'websocketConnectionEnabled']
      },
      metadata: {
        created: new Date(),
        modified: new Date(),
        author: 'system',
        tags: ['whatsapp', 'integration', 'audio'],
        version: '1.0.0'
      }
    });
    
    // Regra para páginas de configuração
    this.addRule({
      id: 'config-pages',
      name: 'Páginas de Configuração',
      description: 'Aplica controles para páginas de configuração do sistema',
      enabled: true,
      priority: 90,
      conditions: [
        {
          type: 'pattern',
          value: 'config',
          operator: 'contains'
        }
      ],
      actions: {
        addCategories: ['coreDebugEnabled', 'performanceDebugEnabled'],
        addSubcategories: ['viteConnectionEnabled', 'authStateEnabled', 'cacheOperationsEnabled'],
        addThirdLevel: ['viteConnectionEnabled', 'authStateEnabled', 'cacheHitMissEnabled']
      },
      metadata: {
        created: new Date(),
        modified: new Date(),
        author: 'system',
        tags: ['config', 'system', 'core'],
        version: '1.0.0'
      }
    });
    
    // Regra para páginas comerciais
    this.addRule({
      id: 'commercial-pages',
      name: 'Páginas Comerciais',
      description: 'Aplica controles para funcionalidades comerciais',
      enabled: true,
      priority: 80,
      conditions: [
        {
          type: 'pattern',
          value: 'comercial',
          operator: 'contains'
        }
      ],
      actions: {
        addCategories: ['businessDebugEnabled', 'performanceDebugEnabled'],
        addSubcategories: ['dealContextEnabled', 'mediaLoadingEnabled', 'cacheOperationsEnabled'],
        addThirdLevel: ['dealContextEnabled', 'mediaImageLoadingEnabled', 'cacheHitMissEnabled']
      },
      metadata: {
        created: new Date(),
        modified: new Date(),
        author: 'system',
        tags: ['commercial', 'business', 'performance'],
        version: '1.0.0'
      }
    });
  }
  
  /**
   * ➕ Adiciona uma nova regra
   */
  addRule(rule: CustomMappingRule): void {
    this.rules.set(rule.id, rule);
    console.log(`✅ Regra adicionada: ${rule.name} (ID: ${rule.id})`);
  }
  
  /**
   * 🗑️ Remove uma regra
   */
  removeRule(ruleId: string): boolean {
    const removed = this.rules.delete(ruleId);
    if (removed) {
      console.log(`🗑️ Regra removida: ${ruleId}`);
    }
    return removed;
  }
  
  /**
   * ✏️ Atualiza uma regra existente
   */
  updateRule(ruleId: string, updates: Partial<CustomMappingRule>): boolean {
    const rule = this.rules.get(ruleId);
    if (!rule) return false;
    
    const updatedRule = {
      ...rule,
      ...updates,
      metadata: {
        ...rule.metadata,
        modified: new Date()
      }
    };
    
    this.rules.set(ruleId, updatedRule);
    console.log(`✏️ Regra atualizada: ${ruleId}`);
    return true;
  }
  
  /**
   * 🔍 Obtém uma regra específica
   */
  getRule(ruleId: string): CustomMappingRule | undefined {
    return this.rules.get(ruleId);
  }
  
  /**
   * 📋 Lista todas as regras
   */
  getAllRules(): CustomMappingRule[] {
    return Array.from(this.rules.values()).sort((a, b) => b.priority - a.priority);
  }
  
  /**
   * 🎯 Aplica regras a um item de menu
   */
  applyRulesToMenuItem(menuItem: DebugMenuItemLike): {
    categories: string[];
    subcategories: string[];
    thirdLevel: string[];
    appliedRules: string[];
  } {
    const result = {
      categories: [] as string[],
      subcategories: [] as string[],
      thirdLevel: [] as string[],
      appliedRules: [] as string[]
    };
    
    // Ordena regras por prioridade (maior primeiro)
    const sortedRules = this.getAllRules().filter(rule => rule.enabled);
    
    for (const rule of sortedRules) {
      if (this.ruleEvaluator.evaluateRule(rule, menuItem)) {
        // Aplica ações da regra
        result.categories.push(...rule.actions.addCategories);
        result.subcategories.push(...rule.actions.addSubcategories);
        result.thirdLevel.push(...rule.actions.addThirdLevel);
        
        // Remove controles se especificado
        if (rule.actions.removeCategories) {
          result.categories = result.categories.filter(cat => !rule.actions.removeCategories!.includes(cat));
        }
        if (rule.actions.removeSubcategories) {
          result.subcategories = result.subcategories.filter(sub => !rule.actions.removeSubcategories!.includes(sub));
        }
        if (rule.actions.removeThirdLevel) {
          result.thirdLevel = result.thirdLevel.filter(third => !rule.actions.removeThirdLevel!.includes(third));
        }
        
        result.appliedRules.push(rule.id);
        console.log(`🎯 Regra aplicada: ${rule.name} para ${menuItem.id}`);
      }
    }
    
    // Remove duplicatas
    result.categories = [...new Set(result.categories)];
    result.subcategories = [...new Set(result.subcategories)];
    result.thirdLevel = [...new Set(result.thirdLevel)];
    
    return result;
  }
  
  /**
   * 🔄 Aplica regras a todos os itens de um menu
   */
  applyRulesToMenu(menuItems: unknown[]): Map<string, {
    categories: string[];
    subcategories: string[];
    thirdLevel: string[];
    appliedRules: string[];
  }> {
    const results = new Map();
    
    const processMenuItem = (item: DebugMenuItemLike) => {
      const result = this.applyRulesToMenuItem(item);
      results.set(item.id, result);
      
      // Processa filhos recursivamente
      if (item.children && item.children.length > 0) {
        item.children.forEach(processMenuItem);
      }
    };
    
    menuItems.forEach(processMenuItem);
    return results;
  }
  
  /**
   * 📊 Estatísticas das regras
   */
  getRulesStats(): {
    total: number;
    enabled: number;
    disabled: number;
    byPriority: Record<number, number>;
    byTag: Record<string, number>;
  } {
    const stats = {
      total: this.rules.size,
      enabled: 0,
      disabled: 0,
      byPriority: {} as Record<number, number>,
      byTag: {} as Record<string, number>
    };
    
    this.rules.forEach(rule => {
      if (rule.enabled) {
        stats.enabled++;
      } else {
        stats.disabled++;
      }
      
      // Conta por prioridade
      stats.byPriority[rule.priority] = (stats.byPriority[rule.priority] || 0) + 1;
      
      // Conta por tags
      rule.metadata.tags.forEach(tag => {
        stats.byTag[tag] = (stats.byTag[tag] || 0) + 1;
      });
    });
    
    return stats;
  }
  
  /**
   * 💾 Exporta regras para JSON
   */
  exportRules(): string {
    const rulesData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      rules: Array.from(this.rules.values())
    };
    
    return JSON.stringify(rulesData, null, 2);
  }
  
  /**
   * 📥 Importa regras de JSON
   */
  importRules(jsonData: string): {
    success: boolean;
    imported: number;
    errors: string[];
  } {
    try {
      const data = JSON.parse(jsonData);
      let imported = 0;
      const errors: string[] = [];
      
      if (data.rules && Array.isArray(data.rules)) {
        data.rules.forEach((ruleData: DebugMenuItemLike) => {
          try {
            if (this.validateRuleData(ruleData)) {
              const rule = {
                ...ruleData,
                metadata: {
                  created: new Date(),
                  modified: new Date(),
                  author: 'imported',
                  tags: [],
                  version: '1.0.0',
                  ...(ruleData.metadata || {}),
                }
              } as unknown as CustomMappingRule;
              
              this.addRule(rule);
              imported++;
            } else {
              errors.push(`Regra inválida: ${ruleData.id || 'ID desconhecido'}`);
            }
          } catch (error) {
            errors.push(`Erro ao processar regra: ${error}`);
          }
        });
      }
      
      return { success: true, imported, errors };
      
    } catch (error) {
      return { success: false, imported: 0, errors: [`Erro ao parsear JSON: ${error}`] };
    }
  }
  
  /**
   * ✅ Valida dados de uma regra
   */
  private validateRuleData(ruleData: DebugMenuItemLike): boolean {
    return !!(
      ruleData.id &&
      ruleData.name &&
      ruleData.conditions &&
      ruleData.actions &&
      Array.isArray(ruleData.conditions) &&
      ruleData.conditions.length > 0
    );
  }
}

/**
 * 🎯 AVALIADOR DE REGRAS
 */
class RuleEvaluator {
  /**
   * 🔍 Avalia se uma regra deve ser aplicada
   */
  evaluateRule(rule: CustomMappingRule, menuItem: DebugMenuItemLike): boolean {
    // Todas as condições devem ser verdadeiras (AND lógico)
    return rule.conditions.every(condition => 
      this.evaluateCondition(condition, menuItem)
    );
  }
  
  /**
   * 🔍 Avalia uma condição específica
   */
  private evaluateCondition(condition: CustomMappingRule['conditions'][0], menuItem: DebugMenuItemLike): boolean {
    const { type, value, operator } = condition;
    
    switch (type) {
      case 'exact':
        return this.evaluateExactCondition(value, menuItem, operator);
        
      case 'pattern':
        return this.evaluatePatternCondition(value, menuItem, operator);
        
      case 'regex':
        return this.evaluateRegexCondition(value, menuItem, operator);
        
      case 'function':
        return this.evaluateFunctionCondition(value, menuItem);
        
      default:
        return false;
    }
  }
  
  /**
   * 🔍 Avalia condição exata
   */
  private evaluateExactCondition(value: unknown, menuItem: DebugMenuItemLike, operator?: string): boolean {
    const itemValue = this.extractItemValue(menuItem);
    
    switch (operator) {
      case 'equals':
        return itemValue === value;
      case 'contains':
        return String(itemValue).includes(String(value));
      case 'startsWith':
        return String(itemValue).startsWith(String(value));
      case 'endsWith':
        return String(itemValue).endsWith(String(value));
      default:
        return itemValue === value;
    }
  }
  
  /**
   * 🔍 Avalia condição de padrão
   */
  private evaluatePatternCondition(value: unknown, menuItem: DebugMenuItemLike, operator?: string): boolean {
    const itemValue = this.extractItemValue(menuItem);
    const pattern = String(value).toLowerCase();
    const itemStr = String(itemValue).toLowerCase();
    
    switch (operator) {
      case 'contains':
        return itemStr.includes(pattern);
      case 'startsWith':
        return itemStr.startsWith(pattern);
      case 'endsWith':
        return itemStr.endsWith(pattern);
      default:
        return itemStr.includes(pattern);
    }
  }
  
  /**
   * 🔍 Avalia condição de regex
   */
  private evaluateRegexCondition(value: unknown, menuItem: DebugMenuItemLike, operator?: string): boolean {
    try {
      const regex = new RegExp(String(value), 'i');
      const itemValue = this.extractItemValue(menuItem);
      return regex.test(String(itemValue));
    } catch (error) {
      console.error('❌ Regex inválido:', error);
      return false;
    }
  }
  
  /**
   * 🔍 Avalia condição de função
   */
  private evaluateFunctionCondition(value: unknown, menuItem: DebugMenuItemLike): boolean {
    try {
      if (typeof value === 'function') {
        return value(menuItem);
      }
      return false;
    } catch (error) {
      console.error('❌ Erro ao executar função de condição:', error);
      return false;
    }
  }
  
  /**
   * 🔍 Extrai valor do item para avaliação
   */
  private extractItemValue(menuItem: DebugMenuItemLike): string {
    // Tenta diferentes campos do item
    return menuItem.id || menuItem.label || menuItem.path || menuItem.name || '';
  }
}

// ============================================================================
// INSTÂNCIA GLOBAL
// ============================================================================

export const mappingRulesManager = MappingRulesManager.getInstance();
