/**
 * 🎛️ SISTEMA DE DEBUG MODULAR INTEGRADO
 * 
 * @description Sistema centralizado de debug com controle granular por categorias
 * @see /src/modules/debug-control/docs/CONTROLE_DEBUG_LOGICA.md
 * 
 * @usage
 * - debug.api('Mensagem', { dados });
 * - debug.liveConversation('Status', estado);
 * - debug.selection('Seleção', selection);
 * 
 * @control
 * - UI: DebugLogControl.tsx
 * - Programático: debug.status(), debug.toggle.*
 */

import type { DebugCategory, LogControlState } from '@/core/modules/debug-control/types/logControl';

// 🔑 Interface com o sistema de controle de logs
let logControlState: LogControlState | null = null;

/**
 * 🔗 Função para sincronizar com useLogControl
 */
export const syncLogControl = (state: LogControlState) => {
  logControlState = state;
};

/**
 * 🔗 Função para obter estado atual do controle de logs
 */
export const getLogControlState = (): LogControlState | null => {
  // 💾 Fallback para localStorage se não houver sincronização
  if (!logControlState) {
    try {
      const saved = localStorage.getItem('debug-log-control');
      if (saved) {
        logControlState = JSON.parse(saved);
      }
    } catch (error) {
      console.warn('⚠️ Erro ao carregar estado de debug do localStorage:', error);
    }
  }
  return logControlState;
};

/**
 * 🔍 Função para verificar se uma categoria deve logar
 */
const shouldLog = (category: DebugCategory): boolean => {
  const state = getLogControlState();
  
  if (!state) {
    // 🔄 Fallback para localStorage individual se não houver estado
    const categoryEnabled = localStorage.getItem(`debug-${category}`) === 'true';
    return categoryEnabled;
  }
  
  // 🎛️ Usar estado do useLogControl com subcategorias granulares
  switch (category) {
    // 📤 API e Mensagens
    case 'api':
      return state.debugEnabled || state.messageDebugEnabled || 
             state.apiCallsEnabled || state.apiResponsesEnabled;
    case 'cache':
      return state.debugEnabled || state.messageDebugEnabled || 
             state.cacheOperationsEnabled;
    
    // 💬 Conversas
    case 'selection':
      return state.debugEnabled || state.conversationDebugEnabled || 
             state.conversationSelectionEnabled;
    case 'liveConversation':
      return state.debugEnabled || state.conversationDebugEnabled || 
             state.conversationLoadingEnabled || state.conversationStateEnabled;
    case 'liveConversations':
      return state.debugEnabled || state.conversationDebugEnabled || 
             state.conversationLoadingEnabled;
    case 'liveConversationService':
      return state.debugEnabled || state.conversationDebugEnabled || 
             state.conversationLoadingEnabled;
    case 'atendimentoSidebar':
      return state.debugEnabled || state.conversationDebugEnabled || 
             state.sidebarActionsEnabled;
    
    // 📡 Real-time
    case 'realtime':
      return state.debugEnabled || state.realtimeDebugEnabled || 
             state.websocketEventsEnabled || state.subscriptionStatusEnabled || 
             state.liveUpdatesEnabled;
    
    // ⚡ Performance
    case 'media':
      return state.debugEnabled || state.performanceDebugEnabled || 
             state.mediaLoadingEnabled;
    
    // 🏢 Business Logic
    case 'auth':
      return state.debugEnabled || state.authEventsEnabled;
    case 'permissions':
      return state.debugEnabled || state.userPermissionsEnabled;
    case 'dealContext':
      return state.debugEnabled || state.dealContextEnabled;
    
    // 🔧 Sistema Core
    case 'viteConnection':
      return state.debugEnabled || state.viteConnectionEnabled;
    case 'authState':
      return state.debugEnabled || state.authStateEnabled;
    case 'userProfile':
      return state.debugEnabled || state.userProfileEnabled;
    
    // 🔍 Genéricos
    case 'chats':
    case 'sidebar':
    case 'filtering':
      return state.debugEnabled;
    case 'general':
    default:
      return state.debugEnabled;
  }
};

/**
 * 🎨 Função para criar loggers por categoria
 */
const createLogger = (category: DebugCategory, prefix: string, color: string) => {
  return (message: string, data?: unknown) => {
    if (!shouldLog(category)) return;
    
    const style = `color: ${color}; font-weight: bold;`;
    if (data !== undefined) {
      console.log(`%c${prefix} ${message}`, style, data);
    } else {
      console.log(`%c${prefix} ${message}`, style);
    }
  };
};

/**
 * 🎯 SISTEMA DE DEBUG EXPORTADO
 */
export const debug = {
  // 🌐 API calls e respostas
  api: createLogger('api', '🌐 [api]', '#2563eb'),
  
  // 📤 Envio de mensagens/mídia 
  messagesSender: createLogger('api', '📤 [messagesSender]', '#dc2626'),
  
  // 💬 Conversa individual (useLiveConversation)
  liveConversation: createLogger('liveConversation', '🔄 [liveConversation]', '#16a34a'),
  
  // 📋 Lista de conversas (useLiveConversations)
  liveConversations: createLogger('liveConversations', '📋 [liveConversations]', '#9333ea'),
  
  // 🎯 Seleção de conversas
  selection: createLogger('selection', '🎯 [selection]', '#ea580c'),
  
  // 📱 LiveConversationService
  liveConversationService: createLogger('liveConversationService', '📱 [liveConversationService]', '#0891b2'),
  
  // 🖼️ Media loading e processamento
  media: createLogger('media', '🖼️ [media]', '#dc2626'),
  
  // 📡 Real-time e subscriptions
  realtime: createLogger('realtime', '📡 [realtime]', '#f97316'),
  
  // 🔐 Autenticação
  auth: createLogger('auth', '🔐 [auth]', '#7c3aed'),
  
  // 👥 Permissões
  permissions: createLogger('permissions', '👥 [permissions]', '#059669'),
  
  // 🎛️ Sidebar e navegação
  sidebar: createLogger('sidebar', '🎛️ [sidebar]', '#0891b2'),
  atendimentoSidebar: createLogger('atendimentoSidebar', '📋 [atendimentoSidebar]', '#0891b2'),
  
  // 📊 Chats e mensagens
  chats: createLogger('chats', '📊 [chats]', '#db2777'),
  
  // 💾 Cache
  cache: createLogger('cache', '💾 [cache]', '#059669'),
  
  // 🔍 Filtering
  filtering: createLogger('filtering', '🔍 [filtering]', '#7c2d12'),
  
  // 🏢 Business Logic
  dealContext: createLogger('dealContext', '🏢 [dealContext]', '#7c3aed'),
  
  // 🔧 Sistema Core
  viteConnection: createLogger('viteConnection', '🔧 [viteConnection]', '#3b82f6'),
  authState: createLogger('authState', '🔐 [authState]', '#7c3aed'),
  userProfile: createLogger('userProfile', '👤 [userProfile]', '#059669'),
  
  // 📊 Sistema e Monitoramento
  monitoring: createLogger('monitoring', '📊 [monitoring]', '#dc2626'),
  
  // 🔧 Métodos de log diretos
  warn: createLogger('warn', '⚠️ [warn]', '#f97316'),
  error: createLogger('general', '❌ [error]', '#dc2626'),
  info: createLogger('info', 'ℹ️ [info]', '#3b82f6'),

  success: (message: string, data?: unknown) => {
    if (shouldLog('general')) {
      console.log(`✅ ${message}`, data || '');
    }
  },

  // 📊 Status e informações
  status: () => {
    const state = getLogControlState();
    if (!state) {
      console.log('🔍 Debug Status: Sistema não inicializado');
      return;
    }
    
    console.group('🎛️ Status do Sistema de Debug');
    console.log('🎯 Master Debug:', state.debugEnabled ? '✅ Ativo' : '❌ Inativo');
    console.log('📤 Mensagens & API:', state.messageDebugEnabled ? '✅ Ativo' : '❌ Inativo');
    console.log('💬 Conversas:', state.conversationDebugEnabled ? '✅ Ativo' : '❌ Inativo');
    console.log('📡 Real-time:', state.realtimeDebugEnabled ? '✅ Ativo' : '❌ Inativo');
    console.log('⚡ Performance:', state.performanceDebugEnabled ? '✅ Ativo' : '❌ Inativo');
    console.groupEnd();
  },

  // ⚙️ Controles programáticos para facilitar debug
  toggle: {
    all: (enabled: boolean) => {
      const newState = { debugEnabled: enabled };
      localStorage.setItem('debug-log-control', JSON.stringify(newState));
      console.log(`🎛️ Debug ${enabled ? 'ativado' : 'desativado'} globalmente`);
    },
    
    api: (enabled: boolean) => {
      const current = getLogControlState() || {};
      const newState = { ...current, messageDebugEnabled: enabled };
      localStorage.setItem('debug-log-control', JSON.stringify(newState));
      console.log(`🌐 Debug API ${enabled ? 'ativado' : 'desativado'}`);
    },
    
    conversations: (enabled: boolean) => {
      const current = getLogControlState() || {};
      const newState = { ...current, conversationDebugEnabled: enabled };
      localStorage.setItem('debug-log-control', JSON.stringify(newState));
      console.log(`💬 Debug Conversas ${enabled ? 'ativado' : 'desativado'}`);
    }
  },

  // 🛠️ Função para atualizar configuração
  updateConfig: (newConfig: Partial<LogControlState>) => {
    const current = getLogControlState() || {};
    const updated = { ...current, ...newConfig } as LogControlState;
    localStorage.setItem('debug-log-control', JSON.stringify(updated));
    logControlState = updated;
    console.log('🔧 Configuração de debug atualizada:', newConfig);
  }
};