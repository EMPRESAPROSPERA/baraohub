/**
 * Configuração do Módulo Template
 * 
 * Este é um template de exemplo. Copie esta estrutura para criar novos módulos.
 * 
 * @see src/modules/README.md - Guia completo de módulos
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { templateMenuConfig } from './menu.config';
import { templateSettingsConfig } from './settings.config';

export const templateModuleConfig: ModuleConfig = {
  /**
   * ID único do módulo (kebab-case)
   * Usado para identificação interna
   */
  id: '__template__',
  
  /**
   * Nome do módulo para exibição
   * Aparece no dashboard e agrupamento
   */
  name: 'Template',
  
  /**
   * Versão do módulo (semântica: MAJOR.MINOR.PATCH)
   */
  version: '1.0.0',
  
  /**
   * Descrição breve do módulo
   * Aparece no dashboard de módulos
   */
  description: 'Módulo template para criar novos módulos rapidamente',
  
  /**
   * Sistema e Área (exemplo - ajuste conforme necessário)
   */
  system: 'sistema',
  area: 'sistema',
  
  /**
   * Itens de menu que este módulo adiciona à sidebar
   * Array vazio [] se não tiver menus
   */
  menu: templateMenuConfig,
  
  /**
   * Páginas de configuração que este módulo adiciona
   * Array vazio [] se não tiver settings
   */
  settings: templateSettingsConfig,
  
  /**
   * Se o módulo está ativo
   * false = não será carregado
   * 
   * TEMPLATE: Mantido desabilitado por padrão
   * Este é apenas um exemplo para copiar ao criar novos módulos
   */
  enabled: false,
  
  /**
   * Ordem de carregamento
   * Menor = carrega primeiro
   * Útil para dependências
   */
  order: 999, // Template fica por último
};

/**
 * IMPORTANTE: Este config é exportado como default!
 * O auto-discovery espera: export const XxxModuleConfig
 */
export default templateModuleConfig;



