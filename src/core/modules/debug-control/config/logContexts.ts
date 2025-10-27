/**
 * 🎯 CONFIGURAÇÃO DE CONTEXTOS DE LOG
 * 
 * @description Define contextos organizacionais para os controles de debug
 * @location src/modules/debug-control/config/logContexts.ts
 */

import type { LogContextFilter } from '../types/logControl';

/**
 * 📋 CONTEXTOS ORGANIZACIONAIS
 * 
 * Cada contexto representa uma área funcional da aplicação
 * e agrupa controles de log relacionados
 */
export const LOG_CONTEXTS: LogContextFilter[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Página inicial com indicadores gerais',
    icon: '📊',
    pages: ['/'],
    relevantCategories: ['messageDebugEnabled', 'conversationDebugEnabled', 'realtimeDebugEnabled', 'performanceDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled', 'conversationSelectionEnabled', 'conversationLoadingEnabled', 'websocketEventsEnabled', 'subscriptionStatusEnabled', 'mediaLoadingEnabled', 'cachePerformanceEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled', 'conversationClickEnabled', 'conversationFilterEnabled', 'websocketConnectionEnabled', 'websocketMessagesEnabled', 'mediaImageLoadingEnabled', 'mediaVideoLoadingEnabled']
  },
  {
    id: 'comercial',
    name: 'Comercial',
    description: 'CRM, vendas, indicadores e atendimento',
    icon: '👥',
    pages: ['/comercial/indicadores', '/crm', '/comercial/disparo', '/comercial/atendimento-live'],
    relevantCategories: ['messageDebugEnabled', 'conversationDebugEnabled', 'realtimeDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'audioSendEnabled', 'audioConversionEnabled', 'cacheOperationsEnabled', 'conversationSelectionEnabled', 'conversationLoadingEnabled', 'websocketEventsEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiCallsHeadersEnabled', 'apiResponsesDetailsEnabled', 'audioSendValidationEnabled', 'audioSendRequestEnabled', 'audioConversionDetectionEnabled', 'cacheHitMissEnabled', 'conversationClickEnabled', 'websocketConnectionEnabled']
  },
  {
    id: 'pos-venda',
    name: 'Pós-venda',
    description: 'Atendimento ao cliente e suporte',
    icon: '✅',
    pages: ['/pos-venda'],
    relevantCategories: ['messageDebugEnabled', 'conversationDebugEnabled', 'realtimeDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'audioSendEnabled', 'audioConversionEnabled', 'conversationSelectionEnabled', 'conversationLoadingEnabled', 'websocketEventsEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'audioSendValidationEnabled', 'audioConversionDetectionEnabled', 'conversationClickEnabled', 'websocketConnectionEnabled']
  },
  {
    id: 'financeiro',
    name: 'Financeiro',
    description: 'Gestão financeira e faturamento',
    icon: '💰',
    pages: ['/financeiro'],
    relevantCategories: ['messageDebugEnabled', 'performanceDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled', 'mediaLoadingEnabled', 'cachePerformanceEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled', 'cacheInvalidationEnabled', 'mediaImageLoadingEnabled', 'cacheHitRateEnabled']
  },
  {
    id: 'marketing',
    name: 'Marketing',
    description: 'Campanhas e estratégias de marketing',
    icon: '📢',
    pages: ['/marketing'],
    relevantCategories: ['messageDebugEnabled', 'performanceDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled', 'mediaLoadingEnabled', 'cachePerformanceEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled', 'mediaImageLoadingEnabled', 'cacheHitRateEnabled']
  },
  {
    id: 'parceiros',
    name: 'Parceiros',
    description: 'Gestão de parceiros e relacionamentos',
    icon: '🤝',
    pages: ['/parceiros'],
    relevantCategories: ['messageDebugEnabled', 'userManagementEnabled', 'businessDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'userPermissionsEnabled', 'authEventsEnabled', 'dealContextEnabled', 'userPermissionsEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'dealContextEnabled', 'userPermissionsEnabled', 'authEventsEnabled']
  },
  {
    id: 'indicacoes',
    name: 'Indicações',
    description: 'Sistema de indicações e comissões',
    icon: '📈',
    pages: ['/indicacoes'],
    relevantCategories: ['messageDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled']
  },
  {
    id: 'planejamento',
    name: 'Planejamento',
    description: 'Metas e planejamento estratégico',
    icon: '🎯',
    pages: ['/planejamento'],
    relevantCategories: ['messageDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'cacheOperationsEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled']
  },
  {
    id: 'gestao',
    name: 'Gestão',
    description: 'BI, segurança e gestão administrativa',
    icon: '🏢',
    pages: ['/gestao'],
    relevantCategories: ['messageDebugEnabled', 'userManagementEnabled', 'businessDebugEnabled', 'coreDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'userPermissionsEnabled', 'authEventsEnabled', 'cacheOperationsEnabled', 'dealContextEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'userProfileEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'cacheHitMissEnabled', 'cacheInvalidationEnabled', 'dealContextEnabled', 'userPermissionsEnabled', 'authEventsEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'userProfileEnabled']
  },
  {
    id: 'configuracoes',
    name: 'Configurações',
    description: 'Integrações, Evolution API e permissões',
    icon: '⚙️',
    pages: ['/crm-settings', '/configuracoes/integracoes', '/evolution-config', '/live-view', '/configuracoes/permissoes'],
    relevantCategories: ['messageDebugEnabled', 'userManagementEnabled', 'coreDebugEnabled'],
    relevantSubcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'userPermissionsEnabled', 'authEventsEnabled', 'cacheOperationsEnabled', 'audioSendEnabled', 'audioConversionEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'userProfileEnabled'],
    relevantThirdLevel: ['apiCallsDetailsEnabled', 'apiCallsHeadersEnabled', 'apiCallsTimingEnabled', 'apiResponsesDetailsEnabled', 'apiResponsesStatusEnabled', 'audioSendValidationEnabled', 'audioSendRequestEnabled', 'audioSendStatusEnabled', 'audioConversionDetectionEnabled', 'audioConversionProcessEnabled', 'audioConversionResultEnabled', 'cacheHitMissEnabled', 'cacheInvalidationEnabled', 'userPermissionsEnabled', 'authEventsEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'userProfileEnabled']
  }
];

/**
 * 🏷️ METADADOS PARA BUSCA INTELIGENTE
 * 
 * Mapeia cada controle com palavras-chave e contexto
 */
export const LOG_CONTROL_METADATA: Record<string, {
  keywords: string[];
  relatedPages: string[];
  relatedFeatures: string[];
  priority: 'high' | 'medium' | 'low';
  tags: string[];
}> = {
  // Master Controls
  debugEnabled: {
    keywords: ['master', 'todos', 'global', 'sistema', 'debug'],
    relatedPages: ['*'],
    relatedFeatures: ['*'],
    priority: 'high',
    tags: ['master', 'global']
  },
  
  // Messages & API
  messageDebugEnabled: {
    keywords: ['mensagem', 'api', 'whatsapp', 'envio', 'recebimento'],
    relatedPages: ['/comercial/atendimento-live', '/crm', '/pos-venda'],
    relatedFeatures: ['whatsapp', 'api', 'messaging'],
    priority: 'high',
    tags: ['api', 'messaging']
  },
  
  audioSendEnabled: {
    keywords: ['áudio', 'audio', 'envio', 'send', 'whatsapp', 'mensagem', 'voice'],
    relatedPages: ['/comercial/atendimento-live', '/pos-venda'],
    relatedFeatures: ['audio-send', 'whatsapp', 'media'],
    priority: 'high',
    tags: ['audio', 'send', 'whatsapp']
  },
  
  audioConversionEnabled: {
    keywords: ['conversão', 'conversion', 'formato', 'format', 'áudio', 'audio', 'ogg', 'mp3'],
    relatedPages: ['/comercial/atendimento-live', '/evolution-config'],
    relatedFeatures: ['audio-conversion', 'format-conversion', 'media'],
    priority: 'medium',
    tags: ['audio', 'conversion', 'format']
  },
  
  // API Operations
  apiCallsEnabled: {
    keywords: ['api', 'chamada', 'requisição', 'request', 'http'],
    relatedPages: ['/comercial/atendimento-live', '/crm', '/evolution-config'],
    relatedFeatures: ['api', 'http', 'integration'],
    priority: 'high',
    tags: ['api', 'http', 'network']
  },
  
  apiResponsesEnabled: {
    keywords: ['resposta', 'response', 'api', 'dados', 'retorno'],
    relatedPages: ['/comercial/atendimento-live', '/crm', '/evolution-config'],
    relatedFeatures: ['api', 'response', 'data'],
    priority: 'high',
    tags: ['api', 'response', 'data']
  },
  
  cacheOperationsEnabled: {
    keywords: ['cache', 'armazenamento', 'performance', 'storage'],
    relatedPages: ['/dashboard', '/crm', '/financeiro'],
    relatedFeatures: ['cache', 'performance', 'storage'],
    priority: 'medium',
    tags: ['cache', 'performance']
  },
  
  // User Management
  userManagementEnabled: {
    keywords: ['usuário', 'user', 'permissão', 'auth', 'gestão'],
    relatedPages: ['/configuracoes/permissoes', '/gestao', '/parceiros'],
    relatedFeatures: ['user-management', 'permissions', 'auth'],
    priority: 'high',
    tags: ['user', 'permissions', 'security']
  },
  
  userPermissionsEnabled: {
    keywords: ['permissões', 'permissions', 'acesso', 'roles', 'autorização'],
    relatedPages: ['/configuracoes/permissoes', '/gestao'],
    relatedFeatures: ['permissions', 'access-control', 'security'],
    priority: 'high',
    tags: ['permissions', 'security', 'access']
  },
  
  authEventsEnabled: {
    keywords: ['autenticação', 'login', 'logout', 'auth', 'sessão'],
    relatedPages: ['/configuracoes/permissoes', '/gestao'],
    relatedFeatures: ['authentication', 'security', 'session'],
    priority: 'high',
    tags: ['auth', 'security', 'session']
  }
};

/**
 * 🔍 FUNÇÃO DE BUSCA INTELIGENTE
 * 
 * Busca controles por termo, contexto ou funcionalidade
 */
export function searchLogControls(
  searchTerm: string,
  contextId?: string,
  metadata: typeof LOG_CONTROL_METADATA = LOG_CONTROL_METADATA
): string[] {
  const term = searchTerm.toLowerCase().trim();
  if (!term && (!contextId || contextId === 'all')) return [];
  
  const results = new Set<string>();
  
  // Busca por termo
  if (term) {
    Object.entries(metadata).forEach(([controlId, meta]) => {
      const matches = 
        controlId.toLowerCase().includes(term) ||
        meta.keywords.some(k => k.toLowerCase().includes(term)) ||
        meta.tags.some(t => t.toLowerCase().includes(term)) ||
        meta.relatedFeatures.some(f => f.toLowerCase().includes(term));
      
      if (matches) {
        results.add(controlId);
      }
    });
  }
  
  // Filtro por contexto (páginas do menu)
  if (contextId && contextId !== 'all') {
    const context = LOG_CONTEXTS.find(c => c.id === contextId);
    if (context) {
      const contextControls = [
        ...context.relevantCategories,
        ...context.relevantSubcategories,
        ...context.relevantThirdLevel
      ];
      
      if (term) {
        // Intersecção: busca + contexto
        results.forEach(controlId => {
          if (!contextControls.includes(controlId)) {
            results.delete(controlId);
          }
        });
      } else {
        // Apenas contexto (página selecionada)
        contextControls.forEach(controlId => results.add(controlId));
      }
    }
  }
  
  return Array.from(results);
}
