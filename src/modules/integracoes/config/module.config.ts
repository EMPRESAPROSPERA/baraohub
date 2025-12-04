/**
 * Configuração do Módulo Integrações
 * 
 * Módulo responsável por gerenciar integrações externas e APIs
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { integracoesMenuConfig } from './menu.config';
import { integracoesSettingsConfig } from './settings.config';

export const integracoesModuleConfig: ModuleConfig = {
  id: 'integracoes',
  name: 'Integrações',
  version: '1.0.0',
  description: 'Gerenciamento de integrações externas, APIs e webhooks',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'sistema',
  area: 'integracoes',
  
  // SEM routes - usa DynamicSettingsPage do core
  routes: [],
  
  // Menu (se necessário)
  menu: integracoesMenuConfig,
  
  // Settings que aparecem no DynamicSettingsPage
  settings: integracoesSettingsConfig,
  
  enabled: true,
  order: 30,
};

export default integracoesModuleConfig;


