/**
 * Módulo Atendimento - Ponto de Entrada Principal
 * Sistema modular independente com herança de estilos
 * 
 * @version 1.0.0
 * @author MP Consórcios ERP
 */

import { initAtendimentoStyles, getAtendimentoStyleInfo } from './style-loader.js';
import atendimentoConfig from './atendimento.config.js';

// Exportações do módulo para compatibilidade com TypeScript
export * from './components/index.js';
export * from './hooks/index.js';
export * from './services/index.js';
export * from './types/index.js';
export * from './store/index.js';

/**
 * Classe principal do módulo Atendimento
 */
class AtendimentoModule {
  constructor() {
    this.config = atendimentoConfig;
    this.styleLoader = null;
    this.components = new Map();
    this.routes = new Map();
    this.initialized = false;
  }

  /**
   * Inicializa o módulo
   */
  async init() {
    if (this.initialized) {
      console.warn('Módulo Atendimento já foi inicializado');
      return;
    }

    console.log('🚀 Inicializando Módulo Atendimento...');

    try {
      // 1. Inicializa sistema de estilos
      await this.initStyles();
      
      // 2. Registra componentes
      await this.registerComponents();
      
      // 3. Configura rotas
      await this.setupRoutes();
      
      // 4. Configura APIs
      await this.setupAPI();
      
      // 5. Marca como inicializado
      this.initialized = true;
      
      console.log('✅ Módulo Atendimento inicializado com sucesso');
      
      // Dispara evento de inicialização
      window.dispatchEvent(new CustomEvent('atendimento-module-ready', {
        detail: { module: this, config: this.config }
      }));
      
    } catch (error) {
      console.error('❌ Erro ao inicializar Módulo Atendimento:', error);
      throw error;
    }
  }

  /**
   * Inicializa o sistema de estilos
   */
  async initStyles() {
    this.styleLoader = initAtendimentoStyles();
    
    // Aguarda os estilos carregarem
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    
    const styleInfo = getAtendimentoStyleInfo();
    console.log('🎨 Sistema de estilos:', styleInfo);
  }

  /**
   * Registra componentes do módulo
   */
  async registerComponents() {
    const componentMap = {
      // Layout components
      'AtendimentoLiveLayout': () => import('./components/layout/AtendimentoLiveLayout/AtendimentoLiveLayout.tsx'),
      'AtendimentoLiveSidebar': () => import('./components/layout/AtendimentoLiveSidebar/AtendimentoLiveSidebar.tsx'),
      'WhatsAppLayout': () => import('./components/layout/WhatsAppLayout/WhatsAppLayout.tsx'),
      
      // Chat components
      'ChatHeader': () => import('./components/chat/ChatHeader/ChatHeader.tsx'),
      'MessageList': () => import('./components/chat/MessageList/MessageList.tsx'),
      'MessageInput': () => import('./components/chat/MessageInput/MessageInput.tsx'),
      'MediaRenderer': () => import('./components/media/MediaRenderer/MediaRenderer.tsx'),
      
      // Business components
      'LeadDetailsPanel': () => import('./components/business/LeadDetailsPanel/LeadDetailsPanel.tsx'),
      'AssignmentControls': () => import('./components/layout/AtendimentoLiveLayout/components/AssignmentControls/AssignmentControls.tsx'),
      'LeadAssignmentButton': () => import('./components/business/LeadAssignmentButton/LeadAssignmentButton.tsx'),
    };

    // Registra componentes no sistema
    Object.entries(componentMap).forEach(([name, loader]) => {
      this.components.set(name, loader);
    });

    console.log(`📦 ${this.components.size} componentes registrados`);
  }

  /**
   * Configura rotas do módulo
   */
  async setupRoutes() {
    this.config.routes.pages.forEach(route => {
      this.routes.set(route.path, route);
    });

    console.log(`🛣️ ${this.routes.size} rotas configuradas`);
  }

  /**
   * Configura APIs do módulo
   */
  async setupAPI() {
    // Configura base URL da API
    if (this.config.api.baseUrl) {
      // Aqui você configuraria interceptors, headers, etc.
      console.log(`🔌 API configurada: ${this.config.api.baseUrl}`);
    }
  }

  /**
   * Carrega um componente dinamicamente
   */
  async loadComponent(componentName) {
    const loader = this.components.get(componentName);
    
    if (!loader) {
      throw new Error(`Componente '${componentName}' não encontrado no módulo`);
    }

    try {
      const component = await loader();
      return component.default || component;
    } catch (error) {
      console.error(`Erro ao carregar componente '${componentName}':`, error);
      throw error;
    }
  }

  /**
   * Obtém informações sobre o módulo
   */
  getInfo() {
    return {
      name: this.config.module.name,
      version: this.config.module.version,
      description: this.config.module.description,
      initialized: this.initialized,
      componentsCount: this.components.size,
      routesCount: this.routes.size,
      styleInfo: getAtendimentoStyleInfo()
    };
  }

  /**
   * Desinstala o módulo
   */
  async uninstall() {
    console.log('🗑️ Desinstalando Módulo Atendimento...');
    
    // Remove estilos
    const styleLinks = document.querySelectorAll('link[data-module="atendimento"]');
    styleLinks.forEach(link => link.remove());
    
    // Limpa componentes
    this.components.clear();
    
    // Limpa rotas
    this.routes.clear();
    
    // Marca como não inicializado
    this.initialized = false;
    
    console.log('✅ Módulo Atendimento desinstalado');
  }
}

// Instância global do módulo
let atendimentoModule;

/**
 * Obtém a instância do módulo
 */
export function getAtendimentoModule() {
  if (!atendimentoModule) {
    atendimentoModule = new AtendimentoModule();
  }
  return atendimentoModule;
}

/**
 * Inicializa o módulo automaticamente
 */
export async function initAtendimentoModule() {
  const module = getAtendimentoModule();
  await module.init();
  return module;
}

// Auto-inicialização quando o módulo é importado
if (typeof window !== 'undefined') {
  // Aguarda o DOM estar pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAtendimentoModule);
  } else {
    initAtendimentoModule();
  }
}

// Exportações
export { atendimentoConfig };
export { initAtendimentoStyles, getAtendimentoStyleInfo } from './style-loader.js';
export default AtendimentoModule;
