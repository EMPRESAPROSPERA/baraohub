/**
 * Configuração de Settings - Módulo Marketing
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Target, Facebook, Search } from 'lucide-react';

// Import dos componentes separados
import { MetaAdsSettings } from '../settings/components/MetaAdsSettings';
import { GoogleAdsSettings } from '../settings/components/GoogleAdsSettings';

export const marketingSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'marketing-integrations',
    label: 'Integrações de Marketing',
    icon: Target,
    component: MetaAdsSettings, // Componente padrão (primeira opção)
    category: 'Marketing',
    description: 'Configure Meta Ads e Google Ads para campanhas automáticas',
    group: 'modulo',
    order: 110,
    show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
    children: [
      {
        id: 'marketing-meta',
        label: 'Meta Ads',
        icon: Facebook,
        component: MetaAdsSettings,
        category: 'Marketing',
        description: 'Facebook e Instagram Ads',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 1
      },
      {
        id: 'marketing-google',
        label: 'Google Ads',
        icon: Search,
        component: GoogleAdsSettings,
        category: 'Marketing',
        description: 'Campanhas de pesquisa Google',
        group: 'modulo',
        show: (permissions) => permissions?.role === 'admin' || permissions?.role === 'superadmin',
        order: 2
      }
    ]
  }
];

