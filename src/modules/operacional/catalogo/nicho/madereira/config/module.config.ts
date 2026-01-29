import { lazy } from 'react';
import { ModuleConfig } from '@/core/systems/module-loader';
import { BookOpen, Settings2 } from 'lucide-react';
import { ModuleAccessService } from '@/core/modules/users/services/moduleAccessService';

const CatalogoPage = lazy(() => import('../pages/Catalogo'));

export const catalogoModuleConfig: ModuleConfig = {
  id: 'catalogo',
  name: 'Catálogo',
  version: '1.0.0',
  description: 'Gestão de catálogo de produtos, categorias e preços',
  
  system: 'erp',
  area: 'produtos',
  
  routes: [
    {
      path: '/produtos/catalogo',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/catalogo/produtos',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/catalogo/categorias',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/catalogo/tags',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/catalogo/configuracoes',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    },
    {
      path: '/produtos/catalogo/madeiras',
      component: CatalogoPage,
      requiresAuth: true,
      useLayout: false
    }
  ],

  featureFlag: 'lumber.catalogo',
  
  menu: [
    {
      id: 'catalogo-menu',
      label: 'Catálogo',
      icon: BookOpen,
      path: '/produtos/catalogo/produtos',
      show: (permissions) => {
        // Permitir se tiver acesso a estoque ou especificamente catalogo
        return ModuleAccessService.canAccessSync('estoque', permissions) ||
               ModuleAccessService.canAccessSync('catalogo', permissions);
      },
      order: 4,
      children: [
        {
          id: 'catalogo-produtos',
          label: 'Produtos',
          path: '/produtos/catalogo/produtos',
          icon: BookOpen
        },
        {
          id: 'catalogo-categorias',
          label: 'Categorias',
          path: '/produtos/catalogo/categorias',
          icon: Settings2
        },
        {
          id: 'catalogo-especies',
          label: 'Espécies',
          path: '/produtos/catalogo/madeiras',
          icon: BookOpen
        }
      ]
    }
  ],
  order: 4,
  enabled: true
};

export default catalogoModuleConfig;
