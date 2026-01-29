/**
 * Configuração de Menu - Módulo Estoque
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Package, Boxes, ArrowDownToLine, ArrowUpFromLine, History, Search, LayoutList, Tags, FileCheck, Warehouse, ClipboardList } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const estoqueMenuConfig: MenuItemConfig[] = [
  // Grupo Estoque
  {
    id: 'estoque-ops',
    label: 'Estoque',
    icon: Warehouse,
    description: 'Movimentações e controle de estoque',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('estoque', permissions);
    },
    order: 2,
    children: [
      {
        id: 'estoque-dof',
        label: 'DOF / Lotes',
        icon: FileCheck,
        path: '/produtos/estoque/dof',
        group: 'ops',
        order: 1
      },
      {
        id: 'estoque-entrada',
        label: 'Entrada',
        icon: ArrowDownToLine,
        path: '/produtos/estoque/entrada',
        group: 'ops',
        order: 2
      },
      {
        id: 'estoque-saida',
        label: 'Saída',
        icon: ArrowUpFromLine,
        path: '/produtos/estoque/saida',
        group: 'ops',
        order: 3
      },
      {
        id: 'estoque-movimentacoes',
        label: 'Movimentações',
        icon: History,
        path: '/produtos/estoque/movimentacoes',
        group: 'ops',
        order: 4
      },
      {
        id: 'estoque-inventario',
        label: 'Inventário',
        icon: ClipboardList,
        path: '/produtos/estoque/inventario',
        group: 'ops',
        order: 5
      }
    ]
  }
];
