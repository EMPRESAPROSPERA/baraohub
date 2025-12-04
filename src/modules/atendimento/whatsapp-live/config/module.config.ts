/**
 * Configuração do Módulo WhatsApp Live
 * 
 * Módulo responsável pelo sistema de chat ao vivo do WhatsApp
 */

import { ModuleConfig } from '@/core/systems/module-loader';
import { whatsappLiveSettingsConfig } from './settings.config';

export const whatsappLiveModuleConfig: ModuleConfig = {
  id: 'whatsapp-live',
  name: 'WhatsApp Live',
  version: '2.0.0',
  description: 'Sistema de chat ao vivo com WhatsApp via Evolution API',
  
  // ═══════════════════════════════════════════════════════════
  // HIERARQUIA: Sistema → Área → Módulo
  // ═══════════════════════════════════════════════════════════
  system: 'crm',
  area: 'comercial',

  
  featureFlag: 'core.crm',

  
  menu: [], // Menus definidos em outros lugares por enquanto
  
  // Settings que aparecem no DynamicSettingsPage
  settings: whatsappLiveSettingsConfig,
  
  enabled: true,
  order: 5,
};

export default whatsappLiveModuleConfig;



