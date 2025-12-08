/**
 * Configuração de Menu - CRM Corretora
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Users } from 'lucide-react';

export const crmCorretoraMenuConfig: MenuItemConfig[] = [
  {
    id: 'comercial-crm-corretora',
    label: 'CRM',
    path: '/comercial/crm-corretora',
    icon: Users,
    description: 'Gestão de funis e negócios',
    show: true,
    order: 1
  }
];

