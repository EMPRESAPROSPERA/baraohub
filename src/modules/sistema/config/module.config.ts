/**
 * Configuração do Módulo Sistema
 * 
 * Módulo responsável pelas configurações de infraestrutura do sistema
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { sistemaMenuConfig } from './menu.config';
import { sistemaSettingsConfig } from './settings.config';

export const sistemaModuleConfig: ModuleConfig = {
  id: 'sistema',
  name: 'Sistema',
  version: '1.0.0',
  description: 'Configurações de infraestrutura e sistema',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'sistema',
  area: 'sistema',
  
  menu: sistemaMenuConfig,
  settings: sistemaSettingsConfig,
  
  enabled: true,
  order: 100, // Carrega depois dos módulos de negócio
};

export default sistemaModuleConfig;


