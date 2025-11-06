/**
 * Configuração de Settings - Módulo Disparo
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Send } from 'lucide-react';

// Import direto do componente (teste sem lazy loading)
import { DisparoIntegrationsSettings } from '../settings/components/DisparoIntegrationsSettings';

export const disparoSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'disparo-integrations',
    label: 'Disparo - Integrações',
    icon: Send,
    component: DisparoIntegrationsSettings,
    category: 'Disparo',
    description: 'Configure Evolution API para disparo em massa via webhook',
    group: 'modulo',
    order: 100,
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin'
  }
];

