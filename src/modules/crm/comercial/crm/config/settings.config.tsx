/**
 * Configuração de Settings - Módulo CRM
 */

import { SettingsPageConfig } from '@/core/systems/module-loader';
import { Kanban } from 'lucide-react';
import { FunnelManagementTabs } from '../components/settings/FunnelManagementTabs';

export const crmSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'crm-funis',
    label: 'Funis de Vendas',
    icon: Kanban,
    component: FunnelManagementTabs,
    category: 'CRM',
    description: 'Gerencie seus funis de vendas e estágios do pipeline',
    group: 'modulo',
    show: (permissions) => {
      const canAccessCRM = permissions?.can_access_crm === true;
      const isMarketingOnly = permissions?.role === 'marketing';
      return canAccessCRM && !isMarketingOnly;
    },
    order: 100
  }
];

