/**
 * 🎛️ HOOK DE CONTROLE DE DEBUG MODULAR
 * 
 * @description Hook central para gerenciar todos os aspectos do sistema de debug
 * @see /src/modules/debug-control/docs/CONTROLE_DEBUG_LOGICA.md
 */

import { useEffect, useState } from 'react';
import type { 
  LogControlState, 
  PreservedBusinessState,
  PreservedConversationState,
  PreservedCoreState,
  PreservedPerformanceState,
  PreservedRealtimeState,
  PreservedState
} from '../types/logControl';

const DEFAULT_LOG_STATE: LogControlState = {
  // 🎯 Master controls
  debugEnabled: false,
  
  // 📂 Main categories
  messageDebugEnabled: false,
  conversationDebugEnabled: false,
  realtimeDebugEnabled: false,
  performanceDebugEnabled: false,
  businessDebugEnabled: false,
  coreDebugEnabled: false,
  
  // 📤 Subcategories - Messages & API
  apiCallsEnabled: false,
  apiResponsesEnabled: false,
  cacheOperationsEnabled: false,
  audioSendEnabled: false,
  audioConversionEnabled: false,
  
  // 💬 Subcategories - Conversations
  conversationSelectionEnabled: false,
  conversationLoadingEnabled: false,
  conversationStateEnabled: false,
  sidebarActionsEnabled: false,
  
  // 📡 Subcategories - Real-time
  websocketEventsEnabled: false,
  subscriptionStatusEnabled: false,
  liveUpdatesEnabled: false,
  
  // ⚡ Subcategories - Performance
  mediaLoadingEnabled: false,
  cachePerformanceEnabled: false,
  renderingPerformanceEnabled: false,
  
  // 🏢 Subcategories - Business Logic
  dealContextEnabled: false,
  userPermissionsEnabled: false,
  authEventsEnabled: false,
  
  // 🔧 Subcategories - Sistema Core
  viteConnectionEnabled: false,
  authStateEnabled: false,
  userProfileEnabled: false,
  
  // 🔄 "Todos" switches para cada categoria (Segundo Nível)
  allApiEnabled: false,
  allConversationEnabled: false,
  allRealtimeEnabled: false,
  allPerformanceEnabled: false,
  allBusinessEnabled: false,
  allCoreEnabled: false,
  
  // 🔄 "Todos" switches para cada categoria (Terceiro Nível)
  allApiDetailsEnabled: false,
  allConversationDetailsEnabled: false,
  allRealtimeDetailsEnabled: false,
  allPerformanceDetailsEnabled: false,
  allBusinessDetailsEnabled: false,
  allCoreDetailsEnabled: false,
  allAudioSendDetailsEnabled: false,
  allAudioConversionDetailsEnabled: false,
  
  // 🎯 THIRD LEVEL - API Calls Details
  apiCallsDetailsEnabled: false,
  apiCallsRequestsEnabled: false,
  apiCallsHeadersEnabled: false,
  apiCallsTimingEnabled: false,
  
  // 🎯 THIRD LEVEL - API Responses Details
  apiResponsesDetailsEnabled: false,
  apiResponsesDataEnabled: false,
  apiResponsesErrorsEnabled: false,
  apiResponsesStatusEnabled: false,
  
  // 🎯 THIRD LEVEL - Cache Operations Details
  cacheOperationsDetailsEnabled: false,
  cacheReadEnabled: false,
  cacheWriteEnabled: false,
  cacheDeleteEnabled: false,
  cacheExpiryEnabled: false,

  // 🎯 THIRD LEVEL - Audio Send Details
  audioSendDetailsEnabled: false,
  audioSendValidationEnabled: false,
  audioSendRequestEnabled: false,
  audioSendStatusEnabled: false,

  // 🎯 THIRD LEVEL - Audio Conversion Details
  audioConversionDetailsEnabled: false,
  audioConversionDetectionEnabled: false,
  audioConversionProcessEnabled: false,
  audioConversionResultEnabled: false,
  
  // 🎯 THIRD LEVEL - Conversation Selection Details
  conversationSelectionDetailsEnabled: false,
  conversationClickEnabled: false,
  conversationFilterEnabled: false,
  conversationSearchEnabled: false,
  
  // 🎯 THIRD LEVEL - Conversation Loading Details
  conversationLoadingDetailsEnabled: false,
  conversationFetchEnabled: false,
  conversationPaginationEnabled: false,
  conversationCacheEnabled: false,
  
  // 🎯 THIRD LEVEL - Conversation State Details
  conversationStateDetailsEnabled: false,
  conversationUpdatesEnabled: false,
  conversationSyncEnabled: false,
  conversationOptimisticEnabled: false,
  
  // 🎯 THIRD LEVEL - Sidebar Actions Details
  sidebarActionsDetailsEnabled: false,
  sidebarFiltersEnabled: false,
  sidebarNavigationEnabled: false,
  sidebarResizeEnabled: false,
  
  // 🎯 THIRD LEVEL - WebSocket Details
  websocketDetailsEnabled: false,
  websocketConnectionEnabled: false,
  websocketMessagesEnabled: false,
  websocketErrorsEnabled: false,
  
  // 🎯 THIRD LEVEL - Subscription Details
  subscriptionDetailsEnabled: false,
  subscriptionCreateEnabled: false,
  subscriptionUpdateEnabled: false,
  subscriptionDeleteEnabled: false,
  
  // 🎯 THIRD LEVEL - Live Updates Details
  liveUpdatesDetailsEnabled: false,
  liveUpdatesSyncEnabled: false,
  liveUpdatesConflictEnabled: false,
  liveUpdatesQueueEnabled: false,
  
  // 🎯 THIRD LEVEL - Media Loading Details
  mediaLoadingDetailsEnabled: false,
  mediaImageLoadingEnabled: false,
  mediaVideoLoadingEnabled: false,
  mediaAudioLoadingEnabled: false,
  mediaThumbnailEnabled: false,
  
  // 🎯 THIRD LEVEL - Cache Performance Details
  cachePerformanceDetailsEnabled: false,
  cacheHitRateEnabled: false,
  cacheSizeEnabled: false,
  cacheEvictionEnabled: false,
  
  // 🎯 THIRD LEVEL - Rendering Performance Details
  renderingPerformanceDetailsEnabled: false,
  renderingReRendersEnabled: false,
  renderingMemoizationEnabled: false,
  renderingVirtualizationEnabled: false,
  
  // 🎯 THIRD LEVEL - Deal Context Details
  dealContextDetailsEnabled: false,
  dealContextStateEnabled: false,
  dealContextActionsEnabled: false,
  dealContextValidationEnabled: false,
  
  // 🎯 THIRD LEVEL - User Permissions Details
  userPermissionsDetailsEnabled: false,
  userPermissionsCheckEnabled: false,
  userPermissionsCacheEnabled: false,
  userPermissionsUpdateEnabled: false,
  
  // 🎯 THIRD LEVEL - Auth Events Details
  authEventsDetailsEnabled: false,
  authLoginEnabled: false,
  authLogoutEnabled: false,
  authTokenRefreshEnabled: false,
  authSessionEnabled: false,
  
  // 🎯 THIRD LEVEL - Vite Connection Details
  viteConnectionDetailsEnabled: false,
  viteConnectingEnabled: false,
  viteConnectedEnabled: false,
  viteDisconnectedEnabled: false,
  
  // 🎯 THIRD LEVEL - Auth State Details
  authStateDetailsEnabled: false,
  authStateChangesEnabled: false,
  authStatePersistenceEnabled: false,
  authStateSyncEnabled: false,
  
  // 🎯 THIRD LEVEL - User Profile Details
  userProfileDetailsEnabled: false,
  userProfileLoadingEnabled: false,
  userProfileUpdateEnabled: false,
  userProfileValidationEnabled: false,
};

export const useLogControl = () => {
  const [logState, setLogState] = useState<LogControlState>(DEFAULT_LOG_STATE);
  
  // 🔐 Estados preservados para restaurar quando "Todos" for desativado
  const [preservedApiState, setPreservedApiState] = useState<PreservedState>({ 
    apiCallsEnabled: false, 
    apiResponsesEnabled: false, 
    cacheOperationsEnabled: false,
    audioSendEnabled: false,
    audioConversionEnabled: false
  });
  const [preservedConversationState, setPreservedConversationState] = useState<PreservedConversationState>({ 
    conversationSelectionEnabled: false, 
    conversationLoadingEnabled: false, 
    conversationStateEnabled: false, 
    sidebarActionsEnabled: false 
  });
  const [preservedRealtimeState, setPreservedRealtimeState] = useState<PreservedRealtimeState>({ 
    websocketEventsEnabled: false, 
    subscriptionStatusEnabled: false, 
    liveUpdatesEnabled: false 
  });
  const [preservedPerformanceState, setPreservedPerformanceState] = useState<PreservedPerformanceState>({ 
    mediaLoadingEnabled: false, 
    cachePerformanceEnabled: false, 
    renderingPerformanceEnabled: false 
  });
  const [preservedBusinessState, setPreservedBusinessState] = useState<PreservedBusinessState>({ 
    dealContextEnabled: false, 
    userPermissionsEnabled: false, 
    authEventsEnabled: false 
  });
  const [preservedCoreState, setPreservedCoreState] = useState<PreservedCoreState>({ 
    viteConnectionEnabled: false, 
    authStateEnabled: false, 
    userProfileEnabled: false 
  });

  // 💾 Carregar estado do localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('debug-log-control');
      if (saved) {
        const parsedState = JSON.parse(saved);
        setLogState(prev => ({ ...prev, ...parsedState }));
      }
    } catch (error) {
      console.warn('Erro ao carregar configurações de log:', error);
    }
  }, []);

  // 💾 Salvar estado no localStorage
  const updateLogState = (newState: Partial<LogControlState>) => {
    setLogState(prev => {
      const updated = { ...prev, ...newState };
      try {
        localStorage.setItem('debug-log-control', JSON.stringify(updated));
      } catch (error) {
        console.warn('Erro ao salvar configurações de log:', error);
      }
      return updated;
    });
  };

  // 🎛️ Funções de controle principais
  const toggleDebug = () => updateLogState({ debugEnabled: !logState.debugEnabled });
  const toggleMessageDebug = () => updateLogState({ messageDebugEnabled: !logState.messageDebugEnabled });
  const toggleConversationDebug = () => updateLogState({ conversationDebugEnabled: !logState.conversationDebugEnabled });
  const toggleRealtimeDebug = () => updateLogState({ realtimeDebugEnabled: !logState.realtimeDebugEnabled });
  const togglePerformanceDebug = () => updateLogState({ performanceDebugEnabled: !logState.performanceDebugEnabled });

  // 🔘 Funções de controle de subcategorias - Messages & API
  const toggleApiCalls = () => updateLogState({ apiCallsEnabled: !logState.apiCallsEnabled });
  const toggleApiResponses = () => updateLogState({ apiResponsesEnabled: !logState.apiResponsesEnabled });
  const toggleCacheOperations = () => updateLogState({ cacheOperationsEnabled: !logState.cacheOperationsEnabled });
  const toggleAudioSend = () => updateLogState({ audioSendEnabled: !logState.audioSendEnabled });
  const toggleAudioConversion = () => updateLogState({ audioConversionEnabled: !logState.audioConversionEnabled });

  // 🔘 Funções de controle de subcategorias - Conversations
  const toggleConversationSelection = () => updateLogState({ conversationSelectionEnabled: !logState.conversationSelectionEnabled });
  const toggleConversationLoading = () => updateLogState({ conversationLoadingEnabled: !logState.conversationLoadingEnabled });
  const toggleConversationState = () => updateLogState({ conversationStateEnabled: !logState.conversationStateEnabled });
  const toggleSidebarActions = () => updateLogState({ sidebarActionsEnabled: !logState.sidebarActionsEnabled });

  // 🔘 Funções de controle de subcategorias - Real-time
  const toggleWebsocketEvents = () => updateLogState({ websocketEventsEnabled: !logState.websocketEventsEnabled });
  const toggleSubscriptionStatus = () => updateLogState({ subscriptionStatusEnabled: !logState.subscriptionStatusEnabled });
  const toggleLiveUpdates = () => updateLogState({ liveUpdatesEnabled: !logState.liveUpdatesEnabled });

  // 🔘 Funções de controle de subcategorias - Performance
  const toggleMediaLoading = () => updateLogState({ mediaLoadingEnabled: !logState.mediaLoadingEnabled });
  const toggleCachePerformance = () => updateLogState({ cachePerformanceEnabled: !logState.cachePerformanceEnabled });
  const toggleRenderingPerformance = () => updateLogState({ renderingPerformanceEnabled: !logState.renderingPerformanceEnabled });

  // 🔘 Funções de controle de subcategorias - Business Logic
  const toggleDealContext = () => updateLogState({ dealContextEnabled: !logState.dealContextEnabled });
  const toggleUserPermissions = () => updateLogState({ userPermissionsEnabled: !logState.userPermissionsEnabled });
  const toggleAuthEvents = () => updateLogState({ authEventsEnabled: !logState.authEventsEnabled });

  // 🔘 Funções de controle de subcategorias - Sistema Core
  const toggleViteConnection = () => updateLogState({ viteConnectionEnabled: !logState.viteConnectionEnabled });
  const toggleAuthState = () => updateLogState({ authStateEnabled: !logState.authStateEnabled });
  const toggleUserProfile = () => updateLogState({ userProfileEnabled: !logState.userProfileEnabled });

  // 🔄 FUNÇÕES "TODOS" - Nova lógica inteligente
  
  // API "Todos" - Segundo Nível
  const toggleAllApi = () => {
    if (!logState.allApiEnabled) {
      // 💾 Salvar estado atual antes de ativar "Todos"
      setPreservedApiState({
        apiCallsEnabled: logState.apiCallsEnabled,
        apiResponsesEnabled: logState.apiResponsesEnabled,
        cacheOperationsEnabled: logState.cacheOperationsEnabled,
        audioSendEnabled: logState.audioSendEnabled,
        audioConversionEnabled: logState.audioConversionEnabled,
      });
      // ✅ Ativar "Todos" + forçar todos os subitens
      updateLogState({
        allApiEnabled: true,
        apiCallsEnabled: true,
        apiResponsesEnabled: true,
        cacheOperationsEnabled: true,
        audioSendEnabled: true,
        audioConversionEnabled: true,
      });
    } else {
      // 🔄 Desativar "Todos" + restaurar estado preservado
      updateLogState({
        allApiEnabled: false,
        apiCallsEnabled: preservedApiState.apiCallsEnabled,
        apiResponsesEnabled: preservedApiState.apiResponsesEnabled,
        cacheOperationsEnabled: preservedApiState.cacheOperationsEnabled,
        audioSendEnabled: preservedApiState.audioSendEnabled,
        audioConversionEnabled: preservedApiState.audioConversionEnabled,
      });
    }
  };

  // API "Todos" - Terceiro Nível
  const toggleAllApiDetails = () => {
    if (!logState.allApiDetailsEnabled) {
      // ✅ Ativar todos os detalhes da API
      updateLogState({
        allApiDetailsEnabled: true,
        apiCallsDetailsEnabled: true,
        apiCallsRequestsEnabled: true,
        apiCallsHeadersEnabled: true,
        apiCallsTimingEnabled: true,
        apiResponsesDetailsEnabled: true,
        apiResponsesDataEnabled: true,
        apiResponsesErrorsEnabled: true,
        apiResponsesStatusEnabled: true,
        cacheOperationsDetailsEnabled: true,
        cacheReadEnabled: true,
        cacheWriteEnabled: true,
        cacheDeleteEnabled: true,
        cacheExpiryEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes da API
      updateLogState({
        allApiDetailsEnabled: false,
        apiCallsDetailsEnabled: false,
        apiCallsRequestsEnabled: false,
        apiCallsHeadersEnabled: false,
        apiCallsTimingEnabled: false,
        apiResponsesDetailsEnabled: false,
        apiResponsesDataEnabled: false,
        apiResponsesErrorsEnabled: false,
        apiResponsesStatusEnabled: false,
        cacheOperationsDetailsEnabled: false,
        cacheReadEnabled: false,
        cacheWriteEnabled: false,
        cacheDeleteEnabled: false,
        cacheExpiryEnabled: false,
      });
    }
  };

  // Audio Send "Todos" - Terceiro Nível
  const toggleAllAudioSendDetails = () => {
    if (!logState.allAudioSendDetailsEnabled) {
      updateLogState({
        allAudioSendDetailsEnabled: true,
        audioSendDetailsEnabled: true,
        audioSendValidationEnabled: true,
        audioSendRequestEnabled: true,
        audioSendStatusEnabled: true,
      });
    } else {
      updateLogState({
        allAudioSendDetailsEnabled: false,
        audioSendDetailsEnabled: false,
        audioSendValidationEnabled: false,
        audioSendRequestEnabled: false,
        audioSendStatusEnabled: false,
      });
    }
  };

  // Audio Conversion "Todos" - Terceiro Nível
  const toggleAllAudioConversionDetails = () => {
    if (!logState.allAudioConversionDetailsEnabled) {
      updateLogState({
        allAudioConversionDetailsEnabled: true,
        audioConversionDetailsEnabled: true,
        audioConversionDetectionEnabled: true,
        audioConversionProcessEnabled: true,
        audioConversionResultEnabled: true,
      });
    } else {
      updateLogState({
        allAudioConversionDetailsEnabled: false,
        audioConversionDetailsEnabled: false,
        audioConversionDetectionEnabled: false,
        audioConversionProcessEnabled: false,
        audioConversionResultEnabled: false,
      });
    }
  };

  // Conversation "Todos" - Segundo Nível
  const toggleAllConversation = () => {
    if (!logState.allConversationEnabled) {
      setPreservedConversationState({
        conversationSelectionEnabled: logState.conversationSelectionEnabled,
        conversationLoadingEnabled: logState.conversationLoadingEnabled,
        conversationStateEnabled: logState.conversationStateEnabled,
        sidebarActionsEnabled: logState.sidebarActionsEnabled,
      });
      updateLogState({
        allConversationEnabled: true,
        conversationSelectionEnabled: true,
        conversationLoadingEnabled: true,
        conversationStateEnabled: true,
        sidebarActionsEnabled: true,
      });
    } else {
      updateLogState({
        allConversationEnabled: false,
        conversationSelectionEnabled: preservedConversationState.conversationSelectionEnabled,
        conversationLoadingEnabled: preservedConversationState.conversationLoadingEnabled,
        conversationStateEnabled: preservedConversationState.conversationStateEnabled,
        sidebarActionsEnabled: preservedConversationState.sidebarActionsEnabled,
      });
    }
  };

  // Conversation "Todos" - Terceiro Nível
  const toggleAllConversationDetails = () => {
    if (!logState.allConversationDetailsEnabled) {
      // ✅ Ativar todos os detalhes das conversas
      updateLogState({
        allConversationDetailsEnabled: true,
        conversationSelectionDetailsEnabled: true,
        conversationClickEnabled: true,
        conversationFilterEnabled: true,
        conversationSearchEnabled: true,
        conversationLoadingDetailsEnabled: true,
        conversationFetchEnabled: true,
        conversationPaginationEnabled: true,
        conversationCacheEnabled: true,
        conversationStateDetailsEnabled: true,
        conversationUpdatesEnabled: true,
        conversationSyncEnabled: true,
        conversationOptimisticEnabled: true,
        sidebarActionsDetailsEnabled: true,
        sidebarFiltersEnabled: true,
        sidebarNavigationEnabled: true,
        sidebarResizeEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes das conversas
      updateLogState({
        allConversationDetailsEnabled: false,
        conversationSelectionDetailsEnabled: false,
        conversationClickEnabled: false,
        conversationFilterEnabled: false,
        conversationSearchEnabled: false,
        conversationLoadingDetailsEnabled: false,
        conversationFetchEnabled: false,
        conversationPaginationEnabled: false,
        conversationCacheEnabled: false,
        conversationStateDetailsEnabled: false,
        conversationUpdatesEnabled: false,
        conversationSyncEnabled: false,
        conversationOptimisticEnabled: false,
        sidebarActionsDetailsEnabled: false,
        sidebarFiltersEnabled: false,
        sidebarNavigationEnabled: false,
        sidebarResizeEnabled: false,
      });
    }
  };

  // Realtime "Todos" - Segundo Nível
  const toggleAllRealtime = () => {
    if (!logState.allRealtimeEnabled) {
      setPreservedRealtimeState({
        websocketEventsEnabled: logState.websocketEventsEnabled,
        subscriptionStatusEnabled: logState.subscriptionStatusEnabled,
        liveUpdatesEnabled: logState.liveUpdatesEnabled,
      });
      updateLogState({
        allRealtimeEnabled: true,
        websocketEventsEnabled: true,
        subscriptionStatusEnabled: true,
        liveUpdatesEnabled: true,
      });
    } else {
      updateLogState({
        allRealtimeEnabled: false,
        websocketEventsEnabled: preservedRealtimeState.websocketEventsEnabled,
        subscriptionStatusEnabled: preservedRealtimeState.subscriptionStatusEnabled,
        liveUpdatesEnabled: preservedRealtimeState.liveUpdatesEnabled,
      });
    }
  };

  // Realtime "Todos" - Terceiro Nível
  const toggleAllRealtimeDetails = () => {
    if (!logState.allRealtimeDetailsEnabled) {
      // ✅ Ativar todos os detalhes do realtime
      updateLogState({
        allRealtimeDetailsEnabled: true,
        websocketDetailsEnabled: true,
        websocketConnectionEnabled: true,
        websocketMessagesEnabled: true,
        websocketErrorsEnabled: true,
        subscriptionDetailsEnabled: true,
        subscriptionCreateEnabled: true,
        subscriptionUpdateEnabled: true,
        subscriptionDeleteEnabled: true,
        liveUpdatesDetailsEnabled: true,
        liveUpdatesSyncEnabled: true,
        liveUpdatesConflictEnabled: true,
        liveUpdatesQueueEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes do realtime
      updateLogState({
        allRealtimeDetailsEnabled: false,
        websocketDetailsEnabled: false,
        websocketConnectionEnabled: false,
        websocketMessagesEnabled: false,
        websocketErrorsEnabled: false,
        subscriptionDetailsEnabled: false,
        subscriptionCreateEnabled: false,
        subscriptionUpdateEnabled: false,
        subscriptionDeleteEnabled: false,
        liveUpdatesDetailsEnabled: false,
        liveUpdatesSyncEnabled: false,
        liveUpdatesConflictEnabled: false,
        liveUpdatesQueueEnabled: false,
      });
    }
  };

  // Performance "Todos" - Segundo Nível
  const toggleAllPerformance = () => {
    if (!logState.allPerformanceEnabled) {
      setPreservedPerformanceState({
        mediaLoadingEnabled: logState.mediaLoadingEnabled,
        cachePerformanceEnabled: logState.cachePerformanceEnabled,
        renderingPerformanceEnabled: logState.renderingPerformanceEnabled,
      });
      updateLogState({
        allPerformanceEnabled: true,
        mediaLoadingEnabled: true,
        cachePerformanceEnabled: true,
        renderingPerformanceEnabled: true,
      });
    } else {
      updateLogState({
        allPerformanceEnabled: false,
        mediaLoadingEnabled: preservedPerformanceState.mediaLoadingEnabled,
        cachePerformanceEnabled: preservedPerformanceState.cachePerformanceEnabled,
        renderingPerformanceEnabled: preservedPerformanceState.renderingPerformanceEnabled,
      });
    }
  };

  // Performance "Todos" - Terceiro Nível
  const toggleAllPerformanceDetails = () => {
    if (!logState.allPerformanceDetailsEnabled) {
      // ✅ Ativar todos os detalhes de performance
      updateLogState({
        allPerformanceDetailsEnabled: true,
        mediaLoadingDetailsEnabled: true,
        mediaImageLoadingEnabled: true,
        mediaVideoLoadingEnabled: true,
        mediaAudioLoadingEnabled: true,
        mediaThumbnailEnabled: true,
        cachePerformanceDetailsEnabled: true,
        cacheHitRateEnabled: true,
        cacheSizeEnabled: true,
        cacheEvictionEnabled: true,
        renderingPerformanceDetailsEnabled: true,
        renderingReRendersEnabled: true,
        renderingMemoizationEnabled: true,
        renderingVirtualizationEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes de performance
      updateLogState({
        allPerformanceDetailsEnabled: false,
        mediaLoadingDetailsEnabled: false,
        mediaImageLoadingEnabled: false,
        mediaVideoLoadingEnabled: false,
        mediaAudioLoadingEnabled: false,
        mediaThumbnailEnabled: false,
        cachePerformanceDetailsEnabled: false,
        cacheHitRateEnabled: false,
        cacheSizeEnabled: false,
        cacheEvictionEnabled: false,
        renderingPerformanceDetailsEnabled: false,
        renderingReRendersEnabled: false,
        renderingMemoizationEnabled: false,
        renderingVirtualizationEnabled: false,
      });
    }
  };

  // Business "Todos" - Segundo Nível
  const toggleAllBusiness = () => {
    if (!logState.allBusinessEnabled) {
      setPreservedBusinessState({
        dealContextEnabled: logState.dealContextEnabled,
        userPermissionsEnabled: logState.userPermissionsEnabled,
        authEventsEnabled: logState.authEventsEnabled,
      });
      updateLogState({
        allBusinessEnabled: true,
        dealContextEnabled: true,
        userPermissionsEnabled: true,
        authEventsEnabled: true,
      });
    } else {
      updateLogState({
        allBusinessEnabled: false,
        dealContextEnabled: preservedBusinessState.dealContextEnabled,
        userPermissionsEnabled: preservedBusinessState.userPermissionsEnabled,
        authEventsEnabled: preservedBusinessState.authEventsEnabled,
      });
    }
  };

  // Business "Todos" - Terceiro Nível
  const toggleAllBusinessDetails = () => {
    if (!logState.allBusinessDetailsEnabled) {
      // ✅ Ativar todos os detalhes de business
      updateLogState({
        allBusinessDetailsEnabled: true,
        dealContextDetailsEnabled: true,
        dealContextStateEnabled: true,
        dealContextActionsEnabled: true,
        dealContextValidationEnabled: true,
        userPermissionsDetailsEnabled: true,
        userPermissionsCheckEnabled: true,
        userPermissionsCacheEnabled: true,
        userPermissionsUpdateEnabled: true,
        authEventsDetailsEnabled: true,
        authLoginEnabled: true,
        authLogoutEnabled: true,
        authTokenRefreshEnabled: true,
        authSessionEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes de business
      updateLogState({
        allBusinessDetailsEnabled: false,
        dealContextDetailsEnabled: false,
        dealContextStateEnabled: false,
        dealContextActionsEnabled: false,
        dealContextValidationEnabled: false,
        userPermissionsDetailsEnabled: false,
        userPermissionsCheckEnabled: false,
        userPermissionsCacheEnabled: false,
        userPermissionsUpdateEnabled: false,
        authEventsDetailsEnabled: false,
        authLoginEnabled: false,
        authLogoutEnabled: false,
        authTokenRefreshEnabled: false,
        authSessionEnabled: false,
      });
    }
  };

  // Core "Todos" - Segundo Nível
  const toggleAllCore = () => {
    if (!logState.allCoreEnabled) {
      setPreservedCoreState({
        viteConnectionEnabled: logState.viteConnectionEnabled,
        authStateEnabled: logState.authStateEnabled,
        userProfileEnabled: logState.userProfileEnabled,
      });
      updateLogState({
        allCoreEnabled: true,
        viteConnectionEnabled: true,
        authStateEnabled: true,
        userProfileEnabled: true,
      });
    } else {
      updateLogState({
        allCoreEnabled: false,
        viteConnectionEnabled: preservedCoreState.viteConnectionEnabled,
        authStateEnabled: preservedCoreState.authStateEnabled,
        userProfileEnabled: preservedCoreState.userProfileEnabled,
      });
    }
  };

  // Core "Todos" - Terceiro Nível
  const toggleAllCoreDetails = () => {
    if (!logState.allCoreDetailsEnabled) {
      // ✅ Ativar todos os detalhes do core
      updateLogState({
        allCoreDetailsEnabled: true,
        viteConnectionDetailsEnabled: true,
        viteConnectingEnabled: true,
        viteConnectedEnabled: true,
        viteDisconnectedEnabled: true,
        authStateDetailsEnabled: true,
        authStateChangesEnabled: true,
        authStatePersistenceEnabled: true,
        authStateSyncEnabled: true,
        userProfileDetailsEnabled: true,
        userProfileLoadingEnabled: true,
        userProfileUpdateEnabled: true,
        userProfileValidationEnabled: true,
      });
    } else {
      // 🔄 Desativar todos os detalhes do core
      updateLogState({
        allCoreDetailsEnabled: false,
        viteConnectionDetailsEnabled: false,
        viteConnectingEnabled: false,
        viteConnectedEnabled: false,
        viteDisconnectedEnabled: false,
        authStateDetailsEnabled: false,
        authStateChangesEnabled: false,
        authStatePersistenceEnabled: false,
        authStateSyncEnabled: false,
        userProfileDetailsEnabled: false,
        userProfileLoadingEnabled: false,
        userProfileUpdateEnabled: false,
        userProfileValidationEnabled: false,
      });
    }
  };

  // 🧮 Funções auxiliares para contar subitens ativos
  const getActiveApiCount = () => {
    return [logState.apiCallsEnabled, logState.apiResponsesEnabled, logState.cacheOperationsEnabled, logState.audioSendEnabled, logState.audioConversionEnabled].filter(Boolean).length;
  };

  const getActiveConversationCount = () => {
    return [logState.conversationSelectionEnabled, logState.conversationLoadingEnabled, logState.conversationStateEnabled, logState.sidebarActionsEnabled].filter(Boolean).length;
  };

  const getActiveRealtimeCount = () => {
    return [logState.websocketEventsEnabled, logState.subscriptionStatusEnabled, logState.liveUpdatesEnabled].filter(Boolean).length;
  };

  const getActivePerformanceCount = () => {
    return [logState.mediaLoadingEnabled, logState.cachePerformanceEnabled, logState.renderingPerformanceEnabled].filter(Boolean).length;
  };

  const getActiveBusinessCount = () => {
    return [logState.dealContextEnabled, logState.userPermissionsEnabled, logState.authEventsEnabled].filter(Boolean).length;
  };

  const getActiveCoreCount = () => {
    return [logState.viteConnectionEnabled, logState.authStateEnabled, logState.userProfileEnabled].filter(Boolean).length;
  };

  // 🔍 Função para verificar se deve logar
  const shouldLog = (category: keyof LogControlState) => {
    // 🎯 Master switch - SE DESATIVADO, NENHUM LOG FUNCIONA
    if (!logState.debugEnabled) return false;
    
    // 🔍 Check specific category
    if (logState[category]) return true;
    
    // 🔍 Check parent categories
    if (category === 'apiCallsEnabled' || category === 'apiResponsesEnabled' || category === 'cacheOperationsEnabled' || category === 'audioSendEnabled' || category === 'audioConversionEnabled' ||
        category === 'apiCallsDetailsEnabled' || category === 'apiCallsRequestsEnabled' || category === 'apiCallsHeadersEnabled' || category === 'apiCallsTimingEnabled' ||
        category === 'apiResponsesDetailsEnabled' || category === 'apiResponsesDataEnabled' || category === 'apiResponsesErrorsEnabled' || category === 'apiResponsesStatusEnabled' ||
        category === 'cacheOperationsDetailsEnabled' || category === 'cacheReadEnabled' || category === 'cacheWriteEnabled' || category === 'cacheDeleteEnabled' || category === 'cacheExpiryEnabled' ||
        category === 'audioSendDetailsEnabled' || category === 'audioSendValidationEnabled' || category === 'audioSendRequestEnabled' || category === 'audioSendStatusEnabled' ||
        category === 'audioConversionDetailsEnabled' || category === 'audioConversionDetectionEnabled' || category === 'audioConversionProcessEnabled' || category === 'audioConversionResultEnabled') {
      return logState.messageDebugEnabled;
    }
    
    if (category === 'conversationSelectionEnabled' || category === 'conversationLoadingEnabled' || 
        category === 'conversationStateEnabled' || category === 'sidebarActionsEnabled' ||
        category === 'conversationSelectionDetailsEnabled' || category === 'conversationClickEnabled' || category === 'conversationFilterEnabled' || category === 'conversationSearchEnabled' ||
        category === 'conversationLoadingDetailsEnabled' || category === 'conversationFetchEnabled' || category === 'conversationPaginationEnabled' || category === 'conversationCacheEnabled' ||
        category === 'conversationStateDetailsEnabled' || category === 'conversationUpdatesEnabled' || category === 'conversationSyncEnabled' || category === 'conversationOptimisticEnabled' ||
        category === 'sidebarActionsDetailsEnabled' || category === 'sidebarFiltersEnabled' || category === 'sidebarNavigationEnabled' || category === 'sidebarResizeEnabled') {
      return logState.conversationDebugEnabled;
    }
    
    if (category === 'websocketEventsEnabled' || category === 'subscriptionStatusEnabled' || category === 'liveUpdatesEnabled' ||
        category === 'websocketDetailsEnabled' || category === 'websocketConnectionEnabled' || category === 'websocketMessagesEnabled' || category === 'websocketErrorsEnabled' ||
        category === 'subscriptionDetailsEnabled' || category === 'subscriptionCreateEnabled' || category === 'subscriptionUpdateEnabled' || category === 'subscriptionDeleteEnabled' ||
        category === 'liveUpdatesDetailsEnabled' || category === 'liveUpdatesSyncEnabled' || category === 'liveUpdatesConflictEnabled' || category === 'liveUpdatesQueueEnabled') {
      return logState.realtimeDebugEnabled;
    }
    
    if (category === 'mediaLoadingEnabled' || category === 'cachePerformanceEnabled' || category === 'renderingPerformanceEnabled' ||
        category === 'mediaLoadingDetailsEnabled' || category === 'mediaImageLoadingEnabled' || category === 'mediaVideoLoadingEnabled' || category === 'mediaAudioLoadingEnabled' || category === 'mediaThumbnailEnabled' ||
        category === 'cachePerformanceDetailsEnabled' || category === 'cacheHitRateEnabled' || category === 'cacheSizeEnabled' || category === 'cacheEvictionEnabled' ||
        category === 'renderingPerformanceDetailsEnabled' || category === 'renderingReRendersEnabled' || category === 'renderingMemoizationEnabled' || category === 'renderingVirtualizationEnabled') {
      return logState.performanceDebugEnabled;
    }
    
    if (category === 'dealContextEnabled' || category === 'userPermissionsEnabled' || category === 'authEventsEnabled' ||
        category === 'dealContextDetailsEnabled' || category === 'dealContextStateEnabled' || category === 'dealContextActionsEnabled' || category === 'dealContextValidationEnabled' ||
        category === 'userPermissionsDetailsEnabled' || category === 'userPermissionsCheckEnabled' || category === 'userPermissionsCacheEnabled' || category === 'userPermissionsUpdateEnabled' ||
        category === 'authEventsDetailsEnabled' || category === 'authLoginEnabled' || category === 'authLogoutEnabled' || category === 'authTokenRefreshEnabled' || category === 'authSessionEnabled') {
      return logState.businessDebugEnabled;
    }
    
    if (category === 'viteConnectionEnabled' || category === 'authStateEnabled' || category === 'userProfileEnabled' ||
        category === 'viteConnectionDetailsEnabled' || category === 'viteConnectingEnabled' || category === 'viteConnectedEnabled' || category === 'viteDisconnectedEnabled' ||
        category === 'authStateDetailsEnabled' || category === 'authStateChangesEnabled' || category === 'authStatePersistenceEnabled' || category === 'authStateSyncEnabled' ||
        category === 'userProfileDetailsEnabled' || category === 'userProfileLoadingEnabled' || category === 'userProfileUpdateEnabled' || category === 'userProfileValidationEnabled') {
      return logState.coreDebugEnabled;
    }
    
    return false;
  };

  return {
    logState,
    updateLogState,
    
    // 🎛️ Main toggles
    toggleDebug,
    toggleMessageDebug,
    toggleConversationDebug,
    toggleRealtimeDebug,
    togglePerformanceDebug,
    
    // 🔘 Subcategory toggles - Messages & API
    toggleApiCalls,
    toggleApiResponses,
    toggleCacheOperations,
    toggleAudioSend,
    toggleAudioConversion,
    
    // 🔘 Subcategory toggles - Conversations
    toggleConversationSelection,
    toggleConversationLoading,
    toggleConversationState,
    toggleSidebarActions,
    
    // 🔘 Subcategory toggles - Real-time
    toggleWebsocketEvents,
    toggleSubscriptionStatus,
    toggleLiveUpdates,
    
    // 🔘 Subcategory toggles - Performance
    toggleMediaLoading,
    toggleCachePerformance,
    toggleRenderingPerformance,
    
    // 🔘 Subcategory toggles - Business Logic
    toggleDealContext,
    toggleUserPermissions,
    toggleAuthEvents,
    
    // 🔘 Subcategory toggles - Sistema Core
    toggleViteConnection,
    toggleAuthState,
    toggleUserProfile,
    
    // 🔄 "Todos" toggles com lógica inteligente (Segundo Nível)
    toggleAllApi,
    toggleAllConversation,
    toggleAllRealtime,
    toggleAllPerformance,
    toggleAllBusiness,
    toggleAllCore,
    
    // 🔄 "Todos" toggles com lógica inteligente (Terceiro Nível)
    toggleAllApiDetails,
    toggleAllAudioSendDetails,
    toggleAllAudioConversionDetails,
    toggleAllConversationDetails,
    toggleAllRealtimeDetails,
    toggleAllPerformanceDetails,
    toggleAllBusinessDetails,
    toggleAllCoreDetails,
    
    // 🧮 Contadores de subitens ativos
    getActiveApiCount,
    getActiveConversationCount,
    getActiveRealtimeCount,
    getActivePerformanceCount,
    getActiveBusinessCount,
    getActiveCoreCount,
    
    // 🔍 Utility
    shouldLog,
  };
};
