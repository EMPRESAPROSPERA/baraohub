/**
 * Configuração de Menu - Módulo Dashboard
 * 
 * Define os itens de menu que este módulo contribui para o sistema
 */

import { MenuItemConfig } from '@/core/module-loader';
import { ModuleAccessService } from '@/core/users/services/moduleAccessService';
import { BarChart3 } from 'lucide-react';

export const dashboardMenuConfig: MenuItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: BarChart3,
    description: 'Visão geral do sistema',
    show: (permissions) => ModuleAccessService.canAccessSync('dashboard', permissions),
    order: 1
  }
];

