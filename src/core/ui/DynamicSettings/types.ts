/**
 * Types - DynamicSettings UI
 * 
 * Tipos específicos para o sistema de settings dinâmicas
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';

/**
 * Props para componentes de settings
 */
export interface SettingsCategoryProps {
  category: string;
  settings: SettingsPageConfig[];
  defaultOpen?: boolean;
}

/**
 * Resumo de configurações por origem
 */
export interface SettingsSummary {
  total: number;
  coreCount: number;
  moduleCount: number;
  byModule: Record<string, number>;
}



