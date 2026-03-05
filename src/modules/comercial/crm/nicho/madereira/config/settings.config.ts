/**
 * Configuração de Settings do Módulo CRM + Comercial
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { disparoSettingsConfig } from '@/modules/comercial/disparo/_base/config/settings.config';

export const crmSettingsConfig: SettingsPageConfig[] = [];

// Agregar settings de todos os submódulos
export const comercialSettingsConfig: SettingsPageConfig[] = [
  ...disparoSettingsConfig,
  ...crmSettingsConfig,
];
