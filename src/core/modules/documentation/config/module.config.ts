/**
 * Configuração do Módulo de Documentação (Wiki)
 * 
 * Módulo Core auto-contido para centralizar e visualizar documentação .md
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { documentationMenuConfig } from './menu.config';
import { documentationSettingsConfig } from './settings.config';

console.log('📚 [Documentation Module] Arquivo module.config.ts carregado!');

export const documentationModuleConfig: ModuleConfig = {
  /**
   * ID único do módulo
   */
  id: 'documentation',
  
  /**
   * Nome para exibição
   */
  name: 'Documentação',
  
  /**
   * Versão
   */
  version: '1.0.0',
  
  /**
   * Descrição
   */
  description: 'Wiki centralizada com toda a documentação técnica do sistema em formato Markdown',
  
  /**
   * Sistema e área
   */
  system: 'sistema',
  area: 'sistema',
  
  /**
   * Itens de menu
   */
  menu: documentationMenuConfig,
  
  /**
   * Páginas de configuração
   */
  settings: documentationSettingsConfig,
  
  /**
   * Módulo ativo
   */
  enabled: true,
  
  /**
   * Ordem de carregamento
   */
  order: 100,
};

console.log('📚 [Documentation Module] Config exportada:', documentationModuleConfig);

export default documentationModuleConfig;


