/**
 * Configuração de Menu - Módulo Estoque
 */

import { MenuItemConfig } from '@/core/systems/module-loader';
import { Package, Boxes, ArrowDownToLine, ArrowUpFromLine, History, Search, LayoutList, Tags, FileCheck, Warehouse, ClipboardList } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

export const estoqueMenuConfig: MenuItemConfig[] = [
  // Grupo Catálogo
  {
    id: 'catalogo',
    label: 'Catálogo',
    icon: Package,
    description: 'Gestão de produtos e categorias',
    show: (permissions) => {
      return ModuleAccessService.canAccessSync('estoque', permissions);
    },
    order: 1,
    children: [
      {
        id: 'catalogo-produtos',
        label: 'Produtos',
        icon: Search,
        path: '/estoque/catalogo/produtos',
        group: 'geral',
        order: 1
      },
      {
        id: 'catalogo-categorias',
        label: 'Categorias',
        icon: LayoutList,
        path: '/estoque/catalogo/categorias',
        group: 'geral',
        order: 2
      },
      {
        id: 'catalogo-tags',
        label: 'Tags',
        icon: Tags,
        path: '/estoque/catalogo/tags',
        group: 'geral',
        order: 3
      }
    ]
  },
  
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
        path: '/estoque/dof',
        group: 'ops',
        order: 1
      },
      {
        id: 'estoque-entrada',
        label: 'Entrada',
        icon: ArrowDownToLine,
        path: '/estoque/entrada',
        group: 'ops',
        order: 2
      },
      {
        id: 'estoque-saida',
        label: 'Saída',
        icon: ArrowUpFromLine,
        path: '/estoque/saida',
        group: 'ops',
        order: 3
      },
      {
        id: 'estoque-movimentacoes',
        label: 'Movimentações',
        icon: History,
        path: '/estoque/movimentacoes',
        group: 'ops',
        order: 4
      },
      {
        id: 'estoque-inventario',
        label: 'Inventário',
        icon: ClipboardList,
        path: '/estoque/inventario',
        group: 'ops',
        order: 5
      }
    ]
  }
];
