/**
 * 🎛️ TIPOS DO SISTEMA DE CONTROLE DE DEBUG
 * 
 * @description Tipagem completa para o sistema modular de debug
 * @see /src/modules/debug-control/docs/CONTROLE_DEBUG_LOGICA.md
 */

export interface LogControlState {
  // 🎯 Master controls
  debugEnabled: boolean;
  
  // 📂 Main categories
  messageDebugEnabled: boolean;
  conversationDebugEnabled: boolean;
  realtimeDebugEnabled: boolean;
  performanceDebugEnabled: boolean;
  businessDebugEnabled: boolean;
  coreDebugEnabled: boolean;
  
  // 📤 Subcategories - Messages & API
  apiCallsEnabled: boolean;
  apiResponsesEnabled: boolean;
  cacheOperationsEnabled: boolean;
  audioSendEnabled: boolean;
  audioConversionEnabled: boolean;
  
  // 💬 Subcategories - Conversations
  conversationSelectionEnabled: boolean;
  conversationLoadingEnabled: boolean;
  conversationStateEnabled: boolean;
  sidebarActionsEnabled: boolean;
  
  // 📡 Subcategories - Real-time
  websocketEventsEnabled: boolean;
  subscriptionStatusEnabled: boolean;
  liveUpdatesEnabled: boolean;
  
  // ⚡ Subcategories - Performance
  mediaLoadingEnabled: boolean;
  cachePerformanceEnabled: boolean;
  renderingPerformanceEnabled: boolean;
  
  // 🏢 Subcategories - Business Logic
  dealContextEnabled: boolean;
  userPermissionsEnabled: boolean;
  authEventsEnabled: boolean;
  
  // 🔧 Subcategories - Sistema Core
  viteConnectionEnabled: boolean;
  authStateEnabled: boolean;
  userProfileEnabled: boolean;
  
  // 🔄 "Todos" switches para cada categoria
  allApiEnabled: boolean;
  allConversationEnabled: boolean;
  allRealtimeEnabled: boolean;
  allPerformanceEnabled: boolean;
  allBusinessEnabled: boolean;
  allCoreEnabled: boolean;
  
  // 🔄 "Todos" switches para cada categoria (Terceiro Nível)
  allApiDetailsEnabled: boolean;
  allConversationDetailsEnabled: boolean;
  allRealtimeDetailsEnabled: boolean;
  allPerformanceDetailsEnabled: boolean;
  allBusinessDetailsEnabled: boolean;
  allCoreDetailsEnabled: boolean;
  allAudioSendDetailsEnabled: boolean;
  allAudioConversionDetailsEnabled: boolean;
  
  // 🎯 THIRD LEVEL - API Calls Details
  apiCallsDetailsEnabled: boolean;
  apiCallsRequestsEnabled: boolean;
  apiCallsHeadersEnabled: boolean;
  apiCallsTimingEnabled: boolean;
  
  // 🎯 THIRD LEVEL - API Responses Details
  apiResponsesDetailsEnabled: boolean;
  apiResponsesDataEnabled: boolean;
  apiResponsesErrorsEnabled: boolean;
  apiResponsesStatusEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Cache Operations Details
  cacheOperationsDetailsEnabled: boolean;
  cacheReadEnabled: boolean;
  cacheWriteEnabled: boolean;
  cacheDeleteEnabled: boolean;
  cacheExpiryEnabled: boolean;

  // 🎯 THIRD LEVEL - Audio Send Details
  audioSendDetailsEnabled: boolean;
  audioSendValidationEnabled: boolean;
  audioSendRequestEnabled: boolean;
  audioSendStatusEnabled: boolean;

  // 🎯 THIRD LEVEL - Audio Conversion Details
  audioConversionDetailsEnabled: boolean;
  audioConversionDetectionEnabled: boolean;
  audioConversionProcessEnabled: boolean;
  audioConversionResultEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Conversation Selection Details
  conversationSelectionDetailsEnabled: boolean;
  conversationClickEnabled: boolean;
  conversationFilterEnabled: boolean;
  conversationSearchEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Conversation Loading Details
  conversationLoadingDetailsEnabled: boolean;
  conversationFetchEnabled: boolean;
  conversationPaginationEnabled: boolean;
  conversationCacheEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Conversation State Details
  conversationStateDetailsEnabled: boolean;
  conversationUpdatesEnabled: boolean;
  conversationSyncEnabled: boolean;
  conversationOptimisticEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Sidebar Actions Details
  sidebarActionsDetailsEnabled: boolean;
  sidebarFiltersEnabled: boolean;
  sidebarNavigationEnabled: boolean;
  sidebarResizeEnabled: boolean;
  
  // 🎯 THIRD LEVEL - WebSocket Details
  websocketDetailsEnabled: boolean;
  websocketConnectionEnabled: boolean;
  websocketMessagesEnabled: boolean;
  websocketErrorsEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Subscription Details
  subscriptionDetailsEnabled: boolean;
  subscriptionCreateEnabled: boolean;
  subscriptionUpdateEnabled: boolean;
  subscriptionDeleteEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Live Updates Details
  liveUpdatesDetailsEnabled: boolean;
  liveUpdatesSyncEnabled: boolean;
  liveUpdatesConflictEnabled: boolean;
  liveUpdatesQueueEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Media Loading Details
  mediaLoadingDetailsEnabled: boolean;
  mediaImageLoadingEnabled: boolean;
  mediaVideoLoadingEnabled: boolean;
  mediaAudioLoadingEnabled: boolean;
  mediaThumbnailEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Cache Performance Details
  cachePerformanceDetailsEnabled: boolean;
  cacheHitRateEnabled: boolean;
  cacheSizeEnabled: boolean;
  cacheEvictionEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Rendering Performance Details
  renderingPerformanceDetailsEnabled: boolean;
  renderingReRendersEnabled: boolean;
  renderingMemoizationEnabled: boolean;
  renderingVirtualizationEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Deal Context Details
  dealContextDetailsEnabled: boolean;
  dealContextStateEnabled: boolean;
  dealContextActionsEnabled: boolean;
  dealContextValidationEnabled: boolean;
  
  // 🎯 THIRD LEVEL - User Permissions Details
  userPermissionsDetailsEnabled: boolean;
  userPermissionsCheckEnabled: boolean;
  userPermissionsCacheEnabled: boolean;
  userPermissionsUpdateEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Auth Events Details
  authEventsDetailsEnabled: boolean;
  authLoginEnabled: boolean;
  authLogoutEnabled: boolean;
  authTokenRefreshEnabled: boolean;
  authSessionEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Vite Connection Details
  viteConnectionDetailsEnabled: boolean;
  viteConnectingEnabled: boolean;
  viteConnectedEnabled: boolean;
  viteDisconnectedEnabled: boolean;
  
  // 🎯 THIRD LEVEL - Auth State Details
  authStateDetailsEnabled: boolean;
  authStateChangesEnabled: boolean;
  authStatePersistenceEnabled: boolean;
  authStateSyncEnabled: boolean;
  
  // 🎯 THIRD LEVEL - User Profile Details
  userProfileDetailsEnabled: boolean;
  userProfileLoadingEnabled: boolean;
  userProfileUpdateEnabled: boolean;
  userProfileValidationEnabled: boolean;
}

export type LogControlStateMap = LogControlState;

/**
 * 🔧 Estado preservado para restauração após desativar "Todos"
 */
export interface PreservedState {
  apiCallsEnabled: boolean;
  apiResponsesEnabled: boolean;
  cacheOperationsEnabled: boolean;
  audioSendEnabled: boolean;
  audioConversionEnabled: boolean;
}

export interface PreservedConversationState {
  conversationSelectionEnabled: boolean;
  conversationLoadingEnabled: boolean;
  conversationStateEnabled: boolean;
  sidebarActionsEnabled: boolean;
}

export interface PreservedRealtimeState {
  websocketEventsEnabled: boolean;
  subscriptionStatusEnabled: boolean;
  liveUpdatesEnabled: boolean;
}

export interface PreservedPerformanceState {
  mediaLoadingEnabled: boolean;
  cachePerformanceEnabled: boolean;
  renderingPerformanceEnabled: boolean;
}

export interface PreservedBusinessState {
  dealContextEnabled: boolean;
  userPermissionsEnabled: boolean;
  authEventsEnabled: boolean;
}

export interface PreservedCoreState {
  viteConnectionEnabled: boolean;
  authStateEnabled: boolean;
  userProfileEnabled: boolean;
}

/**
 * 🎨 Categorias de debug disponíveis
 */
export type DebugCategory = 
  // API e Mensagens
  | 'api'
  | 'cache'
  
  // Conversas  
  | 'selection'
  | 'liveConversation'
  | 'liveConversations'
  | 'liveConversationService'
  | 'atendimentoSidebar'
  
  // Real-time
  | 'realtime'
  
  // Performance
  | 'media'
  
  // Business Logic
  | 'auth'
  | 'permissions'
  | 'dealContext'
  
  // Sistema Core
  | 'viteConnection'
  | 'authState'
  | 'userProfile'
  
  // Sistema e Monitoramento
  | 'monitoring'
  | 'info'
  | 'warn'
  
  // Genéricos
  | 'chats'
  | 'sidebar'
  | 'filtering'
  | 'general';

/**
 * 🎯 Contexto de uso para filtros inteligentes
 */
export interface LogContextFilter {
  id: string;
  name: string;
  description: string;
  icon: string;
  pages: string[];
  relevantCategories: string[];
  relevantSubcategories: string[];
  relevantThirdLevel: string[];
}

/**
 * 🆕 NOVO: Mapeamento automático de menu para debug
 */
export interface AutoDebugMapping {
  /** ID único do mapeamento */
  id: string;
  /** Caminho hierárquico no menu (ex: 'configuracoes.integracoes.whatsapp') */
  menuPath: string;
  /** Nível de profundidade no menu */
  depth: number;
  /** Tipo de funcionalidade */
  type: 'page' | 'integration' | 'feature' | 'subsystem';
  /** Categorias de debug automaticamente mapeadas */
  autoCategories: string[];
  /** Subcategorias automaticamente mapeadas */
  autoSubcategories: string[];
  /** Controles de terceiro nível automaticamente mapeados */
  autoThirdLevel: string[];
  /** Regras de mapeamento automático */
  mappingRules: DebugMappingRule[];
}

/**
 * 🆕 NOVO: Regras de mapeamento automático
 */
export interface DebugMappingRule {
  /** Condição para aplicar a regra */
  condition: 'always' | 'whenHasChildren' | 'whenIsIntegration' | 'whenIsFeature';
  /** Categorias a adicionar quando a regra é aplicada */
  addCategories: string[];
  /** Subcategorias a adicionar */
  addSubcategories: string[];
  /** Controles de terceiro nível a adicionar */
  addThirdLevel: string[];
  /** Prioridade da regra (maior = mais específica) */
  priority: number;
}

/**
 * 🆕 NOVO: Sistema de detecção automática de funcionalidades
 */
export interface AutoFeatureDetection {
  /** Detecta automaticamente o tipo de funcionalidade */
  detectType: (menuItem: unknown) => 'page' | 'integration' | 'feature' | 'subsystem';
  /** Mapeia automaticamente controles de debug */
  mapDebugControls: (menuItem: unknown, depth: number) => {
    categories: string[];
    subcategories: string[];
    thirdLevel: string[];
  };
  /** Gera regras de mapeamento automático */
  generateMappingRules: (menuItem: unknown) => DebugMappingRule[];
}

/**
 * 🏷️ Metadados para busca e organização
 */
export interface LogControlMetadata {
  keywords: string[];
  relatedPages: string[];
  relatedFeatures: string[];
  priority: 'high' | 'medium' | 'low';
  tags: string[];
}
