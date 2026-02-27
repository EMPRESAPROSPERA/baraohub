/**
 * 📝 SISTEMA DE TEMPLATES PARA NOVOS TIPOS DE PÁGINA
 * 
 * @description Templates predefinidos para criar contextos de debug rapidamente
 * @location src/modules/debug-control/utils/contextTemplates.ts
 */

import type { LogContextFilter } from '../types/logControl';

/**
 * 🎯 TEMPLATE DE CONTEXTO DE DEBUG
 */
export interface DebugContextTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'integration' | 'system' | 'business' | 'authentication' | 'performance' | 'custom';
  
  // Controles padrão do template
  defaultCategories: string[];
  defaultSubcategories: string[];
  defaultThirdLevel: string[];
  
  // Configurações do template
  config: {
    autoDetect: boolean;
    priority: number;
    tags: string[];
    version: string;
  };
  
  // Metadados
  metadata: {
    created: Date;
    author: string;
    examples: string[];
    documentation: string;
  };
}

/**
 * 🎨 GERENCIADOR DE TEMPLATES
 */
export class ContextTemplateManager {
  private static instance: ContextTemplateManager;
  private templates: Map<string, DebugContextTemplate> = new Map();
  
  constructor() {
    this.loadDefaultTemplates();
  }
  
  /**
   * 🔍 Singleton pattern
   */
  static getInstance(): ContextTemplateManager {
    if (!ContextTemplateManager.instance) {
      ContextTemplateManager.instance = new ContextTemplateManager();
    }
    return ContextTemplateManager.instance;
  }
  
  /**
   * 📋 Carrega templates padrão do sistema
   */
  private loadDefaultTemplates(): void {
    // Template para integrações WhatsApp
    this.addTemplate({
      id: 'whatsapp-integration',
      name: 'Integração WhatsApp',
      description: 'Template para integrações com WhatsApp Business API, incluindo logs de mensagens, áudio e websockets',
      icon: '🔗',
      category: 'integration',
      defaultCategories: ['messageDebugEnabled', 'realtimeDebugEnabled'],
      defaultSubcategories: ['audioSendEnabled', 'audioConversionEnabled', 'websocketEventsEnabled'],
      defaultThirdLevel: ['audioSendValidationEnabled', 'audioConversionDetectionEnabled', 'websocketConnectionEnabled'],
      config: {
        autoDetect: true,
        priority: 100,
        tags: ['whatsapp', 'integration', 'api', 'audio', 'websocket'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['whatsapp-evolution', 'whatsapp-business', 'whatsapp-webhook'],
        documentation: 'https://docs.whatsapp.com/business-api'
      }
    });
    
    // Template para páginas de configuração
    this.addTemplate({
      id: 'system-config',
      name: 'Configuração do Sistema',
      description: 'Template para páginas de configuração do sistema, incluindo logs de performance e estado',
      icon: '⚙️',
      category: 'system',
      defaultCategories: ['coreDebugEnabled', 'performanceDebugEnabled'],
      defaultSubcategories: ['viteConnectionEnabled', 'authStateEnabled', 'cacheOperationsEnabled'],
      defaultThirdLevel: ['viteConnectionEnabled', 'authStateEnabled', 'cacheHitMissEnabled'],
      config: {
        autoDetect: true,
        priority: 90,
        tags: ['system', 'config', 'core', 'performance'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['configuracoes', 'settings', 'admin', 'backoffice'],
        documentation: 'https://docs.system.com/configuration'
      }
    });
    
    // Template para funcionalidades comerciais
    this.addTemplate({
      id: 'business-feature',
      name: 'Funcionalidade Comercial',
      description: 'Template para funcionalidades comerciais, incluindo logs de negócio e performance',
      icon: '💼',
      category: 'business',
      defaultCategories: ['businessDebugEnabled', 'performanceDebugEnabled'],
      defaultSubcategories: ['dealContextEnabled', 'mediaLoadingEnabled', 'cacheOperationsEnabled'],
      defaultThirdLevel: ['dealContextEnabled', 'mediaImageLoadingEnabled', 'cacheHitMissEnabled'],
      config: {
        autoDetect: true,
        priority: 80,
        tags: ['business', 'commercial', 'performance', 'media'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['comercial', 'vendas', 'crm', 'indicadores'],
        documentation: 'https://docs.business.com/features'
      }
    });
    
    // Template para autenticação
    this.addTemplate({
      id: 'authentication',
      name: 'Sistema de Autenticação',
      description: 'Template para funcionalidades de autenticação, incluindo logs de login, logout e tokens',
      icon: '🔐',
      category: 'authentication',
      defaultCategories: ['coreDebugEnabled', 'businessDebugEnabled'],
      defaultSubcategories: ['authStateEnabled', 'userPermissionsEnabled', 'authEventsEnabled'],
      defaultThirdLevel: ['authStateEnabled', 'userProfileEnabled'],
      config: {
        autoDetect: true,
        priority: 95,
        tags: ['auth', 'authentication', 'security', 'login'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['login', 'register', 'profile', 'permissions'],
        documentation: 'https://docs.auth.com/security'
      }
    });
    
    // Template para performance
    this.addTemplate({
      id: 'performance-monitoring',
      name: 'Monitoramento de Performance',
      description: 'Template para monitoramento de performance, incluindo logs de renderização e cache',
      icon: '⚡',
      category: 'performance',
      defaultCategories: ['performanceDebugEnabled'],
      defaultSubcategories: ['mediaLoadingEnabled', 'cacheOperationsEnabled', 'renderingPerformanceEnabled'],
      defaultThirdLevel: ['mediaImageLoadingEnabled', 'cacheHitMissEnabled', 'renderingMetricsEnabled'],
      config: {
        autoDetect: true,
        priority: 85,
        tags: ['performance', 'monitoring', 'cache', 'media'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['dashboard', 'analytics', 'metrics', 'reports'],
        documentation: 'https://docs.performance.com/monitoring'
      }
    });
    
    // Template para APIs externas
    this.addTemplate({
      id: 'external-api',
      name: 'API Externa',
      description: 'Template para integrações com APIs externas, incluindo logs de requisições e respostas',
      icon: '🌐',
      category: 'integration',
      defaultCategories: ['messageDebugEnabled'],
      defaultSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'websocketEventsEnabled'],
      defaultThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'websocketConnectionEnabled'],
      config: {
        autoDetect: true,
        priority: 75,
        tags: ['api', 'external', 'integration', 'websocket'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['webhook', 'rest-api', 'graphql', 'grpc'],
        documentation: 'https://docs.api.com/integration'
      }
    });
    
    // Template para formulários
    this.addTemplate({
      id: 'form-handling',
      name: 'Manipulação de Formulários',
      description: 'Template para formulários e validações, incluindo logs de input e validação',
      icon: '📝',
      category: 'business',
      defaultCategories: ['businessDebugEnabled'],
      defaultSubcategories: ['dealContextEnabled', 'userPermissionsEnabled'],
      defaultThirdLevel: ['dealContextEnabled'],
      config: {
        autoDetect: true,
        priority: 70,
        tags: ['form', 'validation', 'input', 'business'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['cadastro', 'edicao', 'formulario', 'validacao'],
        documentation: 'https://docs.forms.com/validation'
      }
    });
    
    // Template para relatórios
    this.addTemplate({
      id: 'reporting',
      name: 'Sistema de Relatórios',
      description: 'Template para relatórios e análises, incluindo logs de geração e exportação',
      icon: '📊',
      category: 'business',
      defaultCategories: ['businessDebugEnabled', 'performanceDebugEnabled'],
      defaultSubcategories: ['mediaLoadingEnabled', 'dealContextEnabled'],
      defaultThirdLevel: ['mediaImageLoadingEnabled', 'dealContextEnabled'],
      config: {
        autoDetect: true,
        priority: 65,
        tags: ['reports', 'analytics', 'export', 'business'],
        version: '1.0.0'
      },
      metadata: {
        created: new Date(),
        author: 'system',
        examples: ['relatorios', 'analytics', 'export', 'charts'],
        documentation: 'https://docs.reports.com/generation'
      }
    });
  }
  
  /**
   * ➕ Adiciona um novo template
   */
  addTemplate(template: DebugContextTemplate): void {
    this.templates.set(template.id, template);
    console.log(`✅ Template adicionado: ${template.name} (ID: ${template.id})`);
  }
  
  /**
   * 🗑️ Remove um template
   */
  removeTemplate(templateId: string): boolean {
    const removed = this.templates.delete(templateId);
    if (removed) {
      console.log(`🗑️ Template removido: ${templateId}`);
    }
    return removed;
  }
  
  /**
   * ✏️ Atualiza um template existente
   */
  updateTemplate(templateId: string, updates: Partial<DebugContextTemplate>): boolean {
    const template = this.templates.get(templateId);
    if (!template) return false;
    
    const updatedTemplate = {
      ...template,
      ...updates,
      metadata: {
        ...template.metadata,
        created: template.metadata.created // Mantém data de criação original
      }
    };
    
    this.templates.set(templateId, updatedTemplate);
    console.log(`✏️ Template atualizado: ${templateId}`);
    return true;
  }
  
  /**
   * 🔍 Obtém um template específico
   */
  getTemplate(templateId: string): DebugContextTemplate | undefined {
    return this.templates.get(templateId);
  }
  
  /**
   * 📋 Lista todos os templates
   */
  getAllTemplates(): DebugContextTemplate[] {
    return Array.from(this.templates.values()).sort((a, b) => b.config.priority - a.config.priority);
  }
  
  /**
   * 🎯 Obtém templates por categoria
   */
  getTemplatesByCategory(category: DebugContextTemplate['category']): DebugContextTemplate[] {
    return this.getAllTemplates().filter(template => template.category === category);
  }
  
  /**
   * 🔍 Obtém templates por tag
   */
  getTemplatesByTag(tag: string): DebugContextTemplate[] {
    return this.getAllTemplates().filter(template => 
      template.config.tags.some(t => t.toLowerCase().includes(tag.toLowerCase()))
    );
  }
  
  /**
   * 🎯 Aplica template a um item de menu
   */
  applyTemplate(templateId: string, menuItem: unknown): {
    success: boolean;
    context: Partial<LogContextFilter> | null;
    appliedTemplate: DebugContextTemplate | null;
    message: string;
  } {
    const template = this.getTemplate(templateId);
    if (!template) {
      return {
        success: false,
        context: null,
        appliedTemplate: null,
        message: `Template não encontrado: ${templateId}`
      };
    }
    
    // Verifica se o template é aplicável ao item
    if (!this.isTemplateApplicable(template, menuItem)) {
      return {
        success: false,
        context: null,
        appliedTemplate: template,
        message: `Template não é aplicável ao item: ${menuItem.id}`
      };
    }
    
    // Cria contexto baseado no template
    const context: Partial<LogContextFilter> = {
      id: `${menuItem.id}_${template.id}`,
      name: `${template.name} - ${menuItem.label}`,
      description: `${template.description} aplicado a ${menuItem.label}`,
      icon: template.icon,
      pages: [menuItem.id],
      relevantCategories: template.defaultCategories,
      relevantSubcategories: template.defaultSubcategories,
      relevantThirdLevel: template.defaultThirdLevel
    };
    
    console.log(`✅ Template aplicado: ${template.name} para ${menuItem.id}`);
    
    return {
      success: true,
      context,
      appliedTemplate: template,
      message: `Template aplicado com sucesso: ${template.name}`
    };
  }
  
  /**
   * 🔍 Verifica se um template é aplicável a um item
   */
  private isTemplateApplicable(template: DebugContextTemplate, menuItem: unknown): boolean {
    // Verifica se o item tem as características necessárias para o template
    const itemText = `${menuItem.id} ${menuItem.label} ${menuItem.description || ''}`.toLowerCase();
    
    // Verifica se alguma tag do template está presente no item
    return template.config.tags.some(tag => 
      itemText.includes(tag.toLowerCase())
    );
  }
  
  /**
   * 🎯 Sugere template para um item de menu
   */
  suggestTemplate(menuItem: unknown): {
    bestMatch: DebugContextTemplate | null;
    suggestions: Array<{
      template: DebugContextTemplate;
      score: number;
      reason: string;
    }>;
  } {
    const suggestions: Array<{
      template: DebugContextTemplate;
      score: number;
      reason: string;
    }> = [];
    
    this.getAllTemplates().forEach(template => {
      const score = this.calculateTemplateScore(template, menuItem);
      if (score > 0) {
        suggestions.push({
          template,
          score,
          reason: this.getTemplateMatchReason(template, menuItem)
        });
      }
    });
    
    // Ordena por score (maior primeiro)
    suggestions.sort((a, b) => b.score - a.score);
    
    return {
      bestMatch: suggestions.length > 0 ? suggestions[0].template : null,
      suggestions
    };
  }
  
  /**
   * 📊 Calcula score de compatibilidade entre template e item
   */
  private calculateTemplateScore(template: DebugContextTemplate, menuItem: unknown): number {
    let score = 0;
    const itemText = `${menuItem.id} ${menuItem.label} ${menuItem.description || ''}`.toLowerCase();
    
    // Score base por tags
    template.config.tags.forEach(tag => {
      if (itemText.includes(tag.toLowerCase())) {
        score += 10;
      }
    });
    
    // Score por categoria
    if (template.category === 'integration' && itemText.includes('api')) score += 5;
    if (template.category === 'system' && itemText.includes('config')) score += 5;
    if (template.category === 'business' && itemText.includes('comercial')) score += 5;
    if (template.category === 'authentication' && itemText.includes('auth')) score += 5;
    if (template.category === 'performance' && itemText.includes('performance')) score += 5;
    
    // Score por prioridade do template
    score += template.config.priority / 100;
    
    return Math.round(score);
  }
  
  /**
   * 💡 Obtém razão da sugestão de template
   */
  private getTemplateMatchReason(template: DebugContextTemplate, menuItem: unknown): string {
    const itemText = `${menuItem.id} ${menuItem.label} ${menuItem.description || ''}`.toLowerCase();
    const matchingTags = template.config.tags.filter(tag => 
      itemText.includes(tag.toLowerCase())
    );
    
    if (matchingTags.length > 0) {
      return `Tags compatíveis: ${matchingTags.join(', ')}`;
    }
    
    return `Categoria sugerida: ${template.category}`;
  }
  
  /**
   * 📊 Estatísticas dos templates
   */
  getTemplatesStats(): {
    total: number;
    byCategory: Record<string, number>;
    byTag: Record<string, number>;
    autoDetect: number;
  } {
    const stats = {
      total: this.templates.size,
      byCategory: {} as Record<string, number>,
      byTag: {} as Record<string, number>,
      autoDetect: 0
    };
    
    this.templates.forEach(template => {
      // Conta por categoria
      stats.byCategory[template.category] = (stats.byCategory[template.category] || 0) + 1;
      
      // Conta por tags
      template.config.tags.forEach(tag => {
        stats.byTag[tag] = (stats.byTag[tag] || 0) + 1;
      });
      
      // Conta auto-detect
      if (template.config.autoDetect) {
        stats.autoDetect++;
      }
    });
    
    return stats;
  }
  
  /**
   * 💾 Exporta templates para JSON
   */
  exportTemplates(): string {
    const templatesData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      templates: Array.from(this.templates.values())
    };
    
    return JSON.stringify(templatesData, null, 2);
  }
  
  /**
   * 📥 Importa templates de JSON
   */
  importTemplates(jsonData: string): {
    success: boolean;
    imported: number;
    errors: string[];
  } {
    try {
      const data = JSON.parse(jsonData);
      let imported = 0;
      const errors: string[] = [];
      
      if (data.templates && Array.isArray(data.templates)) {
        data.templates.forEach((templateData: unknown) => {
          try {
            if (this.validateTemplateData(templateData)) {
              const template: DebugContextTemplate = {
                ...templateData,
                metadata: {
                  ...templateData.metadata,
                  created: new Date(templateData.metadata.created)
                }
              };
              
              this.addTemplate(template);
              imported++;
            } else {
              errors.push(`Template inválido: ${templateData.id || 'ID desconhecido'}`);
            }
          } catch (error) {
            errors.push(`Erro ao processar template: ${error}`);
          }
        });
      }
      
      return { success: true, imported, errors };
      
    } catch (error) {
      return { success: false, imported: 0, errors: [`Erro ao parsear JSON: ${error}`] };
    }
  }
  
  /**
   * ✅ Valida dados de um template
   */
  private validateTemplateData(templateData: unknown): boolean {
    return !!(
      templateData.id &&
      templateData.name &&
      templateData.defaultCategories &&
      templateData.defaultSubcategories &&
      templateData.defaultThirdLevel &&
      Array.isArray(templateData.defaultCategories) &&
      Array.isArray(templateData.defaultSubcategories) &&
      Array.isArray(templateData.defaultThirdLevel)
    );
  }
}

// ============================================================================
// INSTÂNCIA GLOBAL
// ============================================================================

export const contextTemplateManager = ContextTemplateManager.getInstance();
