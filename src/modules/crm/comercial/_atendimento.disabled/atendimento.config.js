/**
 * Configuração do Módulo Atendimento
 * Define dependências, estilos e configurações específicas do módulo
 */

export const atendimentoConfig = {
  // Metadados do módulo
  module: {
    name: 'atendimento',
    version: '1.0.0',
    description: 'Módulo de Atendimento - Sistema de chat e gestão de conversas',
    author: 'MP Consórcios ERP',
  },

  // Dependências de estilos
  styles: {
    // Estilos globais necessários (prioridade alta)
    global: [
      'src/styles/color-system.css',
      'src/styles/theme.css'
    ],
    
    // Estilos específicos do módulo (fallback)
    module: [
      'src/styles/modules/atendimento/atendimento-theme.css'
    ],
    
    // CSS Modules específicos
    modules: [
      'src/modules/atendimento/components/**/*.module.css'
    ]
  },

  // Configurações de herança de estilos
  styleInheritance: {
    // Variáveis que devem herdar do sistema global
    inheritFromGlobal: [
      '--mp-lavender',
      '--mp-pastel-blue', 
      '--mp-mint-green',
      '--mp-coral-pink',
      '--mp-success-green',
      '--glass-bg-light',
      '--glass-bg-medium',
      '--glass-bg-strong',
      '--glass-border',
      '--background',
      '--foreground',
      '--border',
      '--muted',
      '--muted-foreground'
    ],
    
    // Variáveis específicas do módulo (não sobrescrever)
    moduleSpecific: [
      '--atendimento-chat-header-height',
      '--atendimento-sidebar-width',
      '--atendimento-message-bubble-radius'
    ]
  },

  // Componentes principais do módulo
  components: {
    layout: [
      'AtendimentoLiveLayout',
      'AtendimentoLiveSidebar',
      'WhatsAppLayout'
    ],
    
    chat: [
      'ChatHeader',
      'MessageList',
      'MessageInput',
      'MediaRenderer'
    ],
    
    business: [
      'LeadDetailsPanel',
      'AssignmentControls',
      'LeadAssignmentButton'
    ]
  },

  // Configurações de instalação/atualização
  installation: {
    // Scripts de instalação
    install: [
      'copyStyles',
      'registerComponents',
      'setupRoutes'
    ],
    
    // Scripts de atualização
    update: [
      'updateStyles',
      'migrateComponents',
      'updateRoutes'
    ],
    
    // Scripts de desinstalação
    uninstall: [
      'removeStyles',
      'unregisterComponents',
      'cleanupRoutes'
    ]
  },

  // Configurações de roteamento
  routes: {
    base: '/atendimento',
    pages: [
      {
        path: '/',
        component: 'AtendimentoLiveLayout',
        name: 'Atendimento Principal'
      },
      {
        path: '/conversas',
        component: 'ConversationList',
        name: 'Lista de Conversas'
      },
      {
        path: '/leads',
        component: 'LeadDetailsPanel',
        name: 'Gestão de Leads'
      }
    ]
  },

  // Configurações de API
  api: {
    baseUrl: '/api/atendimento',
    endpoints: {
      conversations: '/conversations',
      messages: '/messages',
      leads: '/leads',
      assignments: '/assignments'
    }
  },

  // Configurações de tema
  theme: {
    // Cores específicas do módulo
    colors: {
      primary: 'var(--mp-lavender)',
      secondary: 'var(--mp-pastel-blue)',
      success: 'var(--mp-success-green)',
      background: 'var(--background)',
      foreground: 'var(--foreground)'
    },
    
    // Componentes que devem usar glassmorphism
    glassmorphism: [
      'AtendimentoLiveSidebar',
      'ChatHeader',
      'LeadDetailsPanel'
    ],
    
    // Componentes que devem usar gradientes
    gradients: [
      'atendimento-button-primary',
      'atendimento-text-gradient'
    ]
  },

  // Configurações de performance
  performance: {
    // Lazy loading de componentes
    lazyComponents: [
      'MediaRenderer',
      'LeadDetailsPanel',
      'AssignmentControls'
    ],
    
    // Preload de recursos críticos
    preload: [
      'src/styles/modules/atendimento/atendimento-theme.css'
    ]
  }
};

// Função para verificar dependências
export function checkDependencies() {
  const missing = [];
  
  // Verifica se os estilos globais existem
  atendimentoConfig.styles.global.forEach(style => {
    if (!document.querySelector(`link[href*="${style}"]`) && 
        !document.querySelector(`style[data-module="${style}"]`)) {
      missing.push(style);
    }
  });
  
  return {
    hasGlobalStyles: missing.length === 0,
    missingStyles: missing,
    canRun: missing.length === 0
  };
}

// Função para carregar estilos do módulo
export function loadModuleStyles() {
  const { missingStyles } = checkDependencies();
  
  if (missingStyles.length > 0) {
    console.warn('Módulo Atendimento: Estilos globais não encontrados, usando fallbacks');
  }
  
  // Carrega estilos específicos do módulo
  atendimentoConfig.styles.module.forEach(style => {
    if (!document.querySelector(`link[href*="${style}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = style;
      link.setAttribute('data-module', 'atendimento');
      document.head.appendChild(link);
    }
  });
}

// Função para registrar componentes
export function registerComponents() {
  // Aqui você registraria os componentes no sistema de módulos
  console.log('Módulo Atendimento: Componentes registrados');
}

export default atendimentoConfig;
