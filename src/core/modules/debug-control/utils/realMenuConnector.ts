/**
 * 🔗 CONECTOR REAL COM MENU DA APLICAÇÃO
 * 
 * @description Conecta o sistema de debug com o menu real da aplicação
 * @location src/modules/debug-control/utils/realMenuConnector.ts
 */

import type { ContentMenuItem } from '@/core/modules/page-system';
import type { AutoDebugMapping, LogContextFilter } from '../types/logControl';

/** Extended window for debug menu globals */
interface DebugWindow extends Window {
  __APP_MENU__?: ContentMenuItem[];
  menuService?: { getMenu: () => Promise<ContentMenuItem[]> };
  useMenu?: () => ContentMenuItem[];
  __ROUTER_CONFIG__?: { routes?: DebugRouteLike[] };
  routes?: DebugRouteLike[];
  __DEBUG_MENU_CACHE__?: { menu: ContentMenuItem[]; timestamp: string };
}

interface DebugRouteLike {
  path?: string;
  name?: string;
  description?: string;
  [key: string]: unknown;
}

const debugWindow = typeof window !== 'undefined' ? (window as unknown as DebugWindow) : undefined;

/**
 * 🎯 CONECTOR REAL DE MENU
 * 
 * Este sistema se conecta com a estrutura real do menu da aplicação
 * e detecta automaticamente novas páginas e funcionalidades
 */
export class RealMenuConnector {
  
  /**
   * 🔍 Conecta com o menu real da aplicação
   */
  static async connectToRealMenu(): Promise<{
    menuItems: ContentMenuItem[];
    isConnected: boolean;
    connectionInfo: {
      timestamp: Date;
      source: 'real' | 'mock' | 'fallback';
      totalItems: number;
      maxDepth: number;
    };
  }> {
    try {
      console.log('🔗 Tentando conectar com menu real da aplicação...');
      
      // 🎯 Estratégia 1: Tentar conectar com menu real
      const realMenu = await this.getRealMenuFromApp();
      if (realMenu && realMenu.length > 0) {
        console.log('✅ Conectado com menu real da aplicação!');
        return {
          menuItems: realMenu,
          isConnected: true,
          connectionInfo: {
            timestamp: new Date(),
            source: 'real',
            totalItems: this.countTotalItems(realMenu),
            maxDepth: this.getMaxDepth(realMenu)
          }
        };
      }
      
      // 🎯 Estratégia 2: Tentar conectar com sistema de roteamento
      const routingMenu = await this.getMenuFromRouting();
      if (routingMenu && routingMenu.length > 0) {
        console.log('✅ Conectado com sistema de roteamento!');
        return {
          menuItems: routingMenu,
          isConnected: true,
          connectionInfo: {
            timestamp: new Date(),
            source: 'real',
            totalItems: this.countTotalItems(routingMenu),
            maxDepth: this.getMaxDepth(routingMenu)
          }
        };
      }
      
      // 🎯 Estratégia 3: Fallback para menu mock
      console.log('⚠️ Usando menu mock como fallback');
      return {
        menuItems: this.getMockMenu(),
        isConnected: false,
        connectionInfo: {
          timestamp: new Date(),
          source: 'mock',
          totalItems: 0,
          maxDepth: 0
        }
      };
      
    } catch (error) {
      console.error('❌ Erro ao conectar com menu real:', error);
      return {
        menuItems: this.getMockMenu(),
        isConnected: false,
        connectionInfo: {
          timestamp: new Date(),
          source: 'fallback',
          totalItems: 0,
          maxDepth: 0
        }
      };
    }
  }
  
  /**
   * 🔍 Tenta obter menu real da aplicação
   */
  private static async getRealMenuFromApp(): Promise<ContentMenuItem[] | null> {
    try {
      // 🎯 Tentativa 1: Verificar se existe um contexto de menu global
      if (debugWindow?.__APP_MENU__) {
        console.log('🔍 Menu encontrado em contexto global');
        return debugWindow?.__APP_MENU__;
      }
      
      // 🎯 Tentativa 2: Verificar se existe um serviço de menu
      if (debugWindow?.menuService) {
        console.log('🔍 Menu encontrado em serviço');
        return await debugWindow?.menuService.getMenu();
      }
      
      // 🎯 Tentativa 3: Verificar se existe um hook de menu
      if (debugWindow?.useMenu) {
        console.log('🔍 Menu encontrado em hook');
        return debugWindow?.useMenu();
      }
      
      return null;
    } catch (error) {
      console.log('🔍 Erro ao tentar obter menu real:', error);
      return null;
    }
  }
  
  /**
   * 🛣️ Tenta obter menu do sistema de roteamento
   */
  private static async getMenuFromRouting(): Promise<ContentMenuItem[] | null> {
    try {
      // 🎯 Tentativa 1: Verificar se existe um router configurado
      if (debugWindow?.__ROUTER_CONFIG__) {
        console.log('🔍 Configuração de roteamento encontrada');
        const routerConfig = debugWindow?.__ROUTER_CONFIG__;
        return this.convertRouterConfigToMenu(routerConfig);
      }
      
      // 🎯 Tentativa 2: Verificar se existe um sistema de rotas
      if (debugWindow?.routes) {
        console.log('🔍 Rotas encontradas');
        const routes = debugWindow?.routes;
        return this.convertRoutesToMenu(routes);
      }
      
      return null;
    } catch (error) {
      console.log('🔍 Erro ao tentar obter menu do roteamento:', error);
      return null;
    }
  }
  
  /**
   * 🔄 Converte configuração de router para menu
   */
  private static convertRouterConfigToMenu(routerConfig: DebugWindow['__ROUTER_CONFIG__']): ContentMenuItem[] {
    try {
      const menuItems: ContentMenuItem[] = [];
      
      // Processa configuração do router
      if (routerConfig.routes) {
        routerConfig.routes.forEach((route: DebugRouteLike) => {
          if (route.path && route.path !== '*' && route.path !== '/') {
            menuItems.push({
              id: route.path.replace(/\//g, '-').replace(/^-/, ''),
              label: route.name || route.path,
              component: () => null,
              description: route.description || `Página ${route.path}`
            });
          }
        });
      }
      
      return menuItems;
    } catch (error) {
      console.log('🔍 Erro ao converter router config:', error);
      return [];
    }
  }
  
  /**
   * 🔄 Converte rotas para menu
   */
  private static convertRoutesToMenu(routes: DebugRouteLike[]): ContentMenuItem[] {
    try {
      const menuItems: ContentMenuItem[] = [];
      
      routes.forEach((route: DebugRouteLike) => {
        if (route.path && route.path !== '*' && route.path !== '/') {
          menuItems.push({
            id: route.path.replace(/\//g, '-').replace(/^-/, ''),
            label: route.name || route.path,
            component: () => null,
            description: route.description || `Página ${route.path}`
          });
        }
      });
      
      return menuItems;
    } catch (error) {
      console.log('🔍 Erro ao converter rotas:', error);
      return [];
    }
  }
  
  /**
   * 📊 Conta total de itens no menu
   */
  private static countTotalItems(menuItems: ContentMenuItem[]): number {
    let count = 0;
    
    const countRecursive = (items: ContentMenuItem[]) => {
      items.forEach(item => {
        count++;
        if (item.children && item.children.length > 0) {
          countRecursive(item.children);
        }
      });
    };
    
    countRecursive(menuItems);
    return count;
  }
  
  /**
   * 📏 Obtém profundidade máxima do menu
   */
  private static getMaxDepth(menuItems: ContentMenuItem[]): number {
    let maxDepth = 0;
    
    const getDepthRecursive = (items: ContentMenuItem[], currentDepth: number) => {
      maxDepth = Math.max(maxDepth, currentDepth);
      
      items.forEach(item => {
        if (item.children && item.children.length > 0) {
          getDepthRecursive(item.children, currentDepth + 1);
        }
      });
    };
    
    getDepthRecursive(menuItems, 0);
    return maxDepth;
  }
  
  /**
   * 🎭 Menu mock como fallback
   */
  private static getMockMenu(): ContentMenuItem[] {
    return [
      {
        id: 'dashboard',
        label: 'Dashboard',
        component: () => null,
        description: 'Página inicial com indicadores gerais'
      },
      {
        id: 'comercial',
        label: 'Comercial',
        component: () => null,
        description: 'CRM, vendas e atendimento',
        children: [
          {
            id: 'indicadores',
            label: 'Indicadores',
            component: () => null,
            description: 'Métricas de vendas e performance'
          },
          {
            id: 'crm',
            label: 'CRM',
            component: () => null,
            description: 'Gestão de relacionamento com clientes'
          }
        ]
      }
    ];
  }
  
  /**
   * 🔄 Atualiza menu em tempo real
   */
  static async updateMenuInRealTime(): Promise<{
    hasChanges: boolean;
    newItems: ContentMenuItem[];
    removedItems: string[];
    changes: {
      added: number;
      removed: number;
      modified: number;
    };
  }> {
    try {
      const currentMenu = await this.connectToRealMenu();
      const previousMenu = this.getPreviousMenu();
      
      if (!previousMenu) {
        // Primeira execução
        this.saveMenu(currentMenu.menuItems);
        return {
          hasChanges: false,
          newItems: [],
          removedItems: [],
          changes: { added: 0, removed: 0, modified: 0 }
        };
      }
      
      // Compara menus
      const changes = this.compareMenus(previousMenu, currentMenu.menuItems);
      
      if (changes.hasChanges) {
        this.saveMenu(currentMenu.menuItems);
      }
      
      return changes;
      
    } catch (error) {
      console.error('❌ Erro ao atualizar menu em tempo real:', error);
      return {
        hasChanges: false,
        newItems: [],
        removedItems: [],
        changes: { added: 0, removed: 0, modified: 0 }
      };
    }
  }
  
  /**
   * 💾 Salva menu atual
   */
  private static saveMenu(menuItems: ContentMenuItem[]): void {
    try {
      if (typeof window !== 'undefined') {
        debugWindow?.__DEBUG_MENU_CACHE__ = {
          menu: menuItems,
          timestamp: new Date().toISOString()
        };
      }
    } catch (error) {
      console.log('🔍 Erro ao salvar menu:', error);
    }
  }
  
  /**
   * 📖 Obtém menu anterior
   */
  private static getPreviousMenu(): ContentMenuItem[] | null {
    try {
      if (debugWindow?.__DEBUG_MENU_CACHE__) {
        return debugWindow?.__DEBUG_MENU_CACHE__.menu;
      }
      return null;
    } catch (error) {
      console.log('🔍 Erro ao obter menu anterior:', error);
      return null;
    }
  }
  
  /**
   * 🔍 Compara dois menus
   */
  private static compareMenus(
    previous: ContentMenuItem[], 
    current: ContentMenuItem[]
  ): {
    hasChanges: boolean;
    newItems: ContentMenuItem[];
    removedItems: string[];
    changes: {
      added: number;
      removed: number;
      modified: number;
    };
  } {
    const previousIds = this.extractAllIds(previous);
    const currentIds = this.extractAllIds(current);
    
    const added = currentIds.filter(id => !previousIds.includes(id));
    const removed = previousIds.filter(id => !currentIds.includes(id));
    
    const hasChanges = added.length > 0 || removed.length > 0;
    
    return {
      hasChanges,
      newItems: current.filter(item => added.includes(item.id)),
      removedItems: removed,
      changes: {
        added: added.length,
        removed: removed.length,
        modified: 0 // Por enquanto não detectamos modificações
      }
    };
  }
  
  /**
   * 🔍 Extrai todos os IDs de um menu
   */
  private static extractAllIds(menuItems: ContentMenuItem[]): string[] {
    const ids: string[] = [];
    
    const extractRecursive = (items: ContentMenuItem[]) => {
      items.forEach(item => {
        ids.push(item.id);
        if (item.children && item.children.length > 0) {
          extractRecursive(item.children);
        }
      });
    };
    
    extractRecursive(menuItems);
    return ids;
  }
}

// ============================================================================
// INSTÂNCIA GLOBAL
// ============================================================================

export const realMenuConnector = new RealMenuConnector();
