/**
 * Configuração de Settings - Módulo Comercial
 * 
 * Agrega settings dos submódulos (disparo, crm, vendas, etc)
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { disparoSettingsConfig } from '@/modules/comercial/disparo/_base/config/settings.config';
import { crmSettingsConfig } from '@/modules/comercial/crm/nicho/madereira/config/settings.config';

// Agregar settings de todos os submódulos
export const comercialSettingsConfig: SettingsPageConfig[] = [
  ...disparoSettingsConfig,
  ...crmSettingsConfig,
  // Outros submódulos podem adicionar suas settings aqui
];

