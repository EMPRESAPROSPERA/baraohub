/**
 * Types - Módulo Template
 * 
 * Centralize todos os types TypeScript do módulo aqui
 */

/**
 * Exemplo de type para entidade
 */
export interface TemplateEntity {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Exemplo de type para formulário
 */
export interface TemplateFormData {
  name: string;
  description?: string;
}

/**
 * Exemplo de type para filtros
 */
export interface TemplateFilters {
  status?: 'active' | 'inactive';
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
}

/**
 * Exemplo de type para configuração
 */
export interface TemplateConfig {
  enabled: boolean;
  apiKey?: string;
  webhookUrl?: string;
}

/**
 * DICAS:
 * - Use interfaces para objects
 * - Use types para unions/intersections
 * - Exporte tudo que pode ser usado fora do módulo
 * - Use nomes descritivos e consistentes
 */



