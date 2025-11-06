/**
 * Configuração de Menu - Módulo Gestão
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';
import { Building2 } from 'lucide-react';

export const gestaoMenuConfig: MenuItemConfig[] = [
  {
    id: 'gestao',
    label: 'Gestão',
    path: '/gestao',
    icon: Building2,
    description: 'Gestão empresarial',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('gestao', permissions);
    },
    order: 9
  }
];

