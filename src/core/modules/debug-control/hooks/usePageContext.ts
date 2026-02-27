/**
 * 🎯 HOOK DE CONTEXTO DE PÁGINA AUTOMÁTICO
 * 
 * @description Detecta automaticamente a página atual e filtra controles de debug
 * @location src/modules/debug-control/hooks/usePageContext.ts
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { LogContextFilter } from '../types/logControl';

/**
 * 🎯 Hook para contexto automático de página
 */
export const usePageContext = (debugContexts: LogContextFilter[]) => {
  const location = useLocation();
  const [currentPage, setCurrentPage] = useState<string>('');
  const [currentContext, setCurrentContext] = useState<LogContextFilter | null>(null);
  const [relevantControls, setRelevantControls] = useState<{
    categories: string[];
    subcategories: string[];
    thirdLevel: string[];
  }>({
    categories: [],
    subcategories: [],
    thirdLevel: []
  });

  /**
   * 🔍 Detecta a página atual baseada na URL
   */
  const detectCurrentPage = useCallback((pathname: string): string => {
    // Remove barras iniciais e finais
    const cleanPath = pathname.replace(/^\/+|\/+$/g, '');
    
    if (!cleanPath) return 'dashboard';
    
    // Converte path para formato de menu (ex: /configuracoes/integracoes -> configuracoes.integracoes)
    return cleanPath.split('/').join('.');
  }, []);

  /**
   * 🎯 Encontra o contexto de debug mais relevante para a página atual
   */
  const findRelevantContext = useCallback((pagePath: string): LogContextFilter | null => {
    if (!pagePath || !debugContexts.length) return null;

    // 🎯 Estratégia 1: Match exato
    const exactMatch = debugContexts.find(context => 
      context.pages.includes(pagePath)
    );
    if (exactMatch) return exactMatch;

    // 🎯 Estratégia 2: Match por prefixo (página pai)
    const prefixMatch = debugContexts.find(context => 
      context.pages.some(page => pagePath.startsWith(page))
    );
    if (prefixMatch) return prefixMatch;

    // 🎯 Estratégia 3: Match por similaridade (mais próximo)
    const similarityMatch = debugContexts.find(context => 
      context.pages.some(page => {
        const pageParts = page.split('.');
        const currentParts = pagePath.split('.');
        
        // Verifica se há sobreposição significativa
        const commonParts = pageParts.filter(part => 
          currentParts.includes(part)
        );
        
        return commonParts.length >= Math.min(pageParts.length, currentParts.length) * 0.5;
      })
    );
    
    if (similarityMatch) return similarityMatch;

    // 🎯 Estratégia 4: Fallback para contexto geral
    return debugContexts.find(context => context.id === 'all') || null;
  }, [debugContexts]);

  /**
   * 🎛️ Filtra controles relevantes baseado no contexto da página
   */
  const filterRelevantControls = useCallback((context: LogContextFilter | null) => {
    if (!context) {
      // Se não há contexto, mostra todos os controles
      return {
        categories: ['messageDebugEnabled', 'conversationDebugEnabled', 'realtimeDebugEnabled', 'performanceDebugEnabled', 'businessDebugEnabled', 'coreDebugEnabled'],
        subcategories: ['apiCallsEnabled', 'apiResponsesEnabled', 'websocketEventsEnabled', 'conversationSelectionEnabled', 'mediaLoadingEnabled', 'cacheOperationsEnabled', 'dealContextEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'audioSendEnabled', 'audioConversionEnabled'],
        thirdLevel: ['apiCallsDetailsEnabled', 'apiResponsesDetailsEnabled', 'websocketConnectionEnabled', 'conversationClickEnabled', 'mediaImageLoadingEnabled', 'cacheHitMissEnabled', 'dealContextEnabled', 'viteConnectionEnabled', 'authStateEnabled', 'audioSendValidationEnabled', 'audioConversionDetectionEnabled']
      };
    }

    // Retorna apenas os controles relevantes para o contexto
    return {
      categories: context.relevantCategories || [],
      subcategories: context.relevantSubcategories || [],
      thirdLevel: context.relevantThirdLevel || []
    };
  }, []);

  /**
   * 🔄 Atualiza contexto quando a página muda
   */
  useEffect(() => {
    const pagePath = detectCurrentPage(location.pathname);
    console.log('🔍 Página detectada:', {
      pathname: location.pathname,
      pagePath,
      timestamp: new Date().toISOString()
    });

    setCurrentPage(pagePath);

    // Encontra contexto relevante
    const context = findRelevantContext(pagePath);
    setCurrentContext(context);

    // Filtra controles relevantes
    const controls = filterRelevantControls(context);
    setRelevantControls(controls);

    console.log('🎯 Contexto de debug aplicado:', {
      page: pagePath,
      context: context?.name || 'Nenhum',
      contextId: context?.id || 'Nenhum',
      categories: controls.categories.length,
      subcategories: controls.subcategories.length,
      thirdLevel: controls.thirdLevel.length
    });

  }, [location.pathname, detectCurrentPage, findRelevantContext, filterRelevantControls]);

  /**
   * 🔍 Verifica se um controle específico é relevante para a página atual
   */
  const isControlRelevant = useCallback((
    controlType: 'category' | 'subcategory' | 'thirdLevel',
    controlId: string
  ): boolean => {
    switch (controlType) {
      case 'category':
        return relevantControls.categories.includes(controlId);
      case 'subcategory':
        return relevantControls.subcategories.includes(controlId);
      case 'thirdLevel':
        return relevantControls.thirdLevel.includes(controlId);
      default:
        return false;
    }
  }, [relevantControls]);

  /**
   * 📊 Estatísticas do contexto atual
   */
  const contextStats = useMemo(() => ({
    currentPage,
    currentContext: currentContext?.name || 'Nenhum',
    totalRelevantControls: 
      relevantControls.categories.length + 
      relevantControls.subcategories.length + 
      relevantControls.thirdLevel.length,
    categories: relevantControls.categories.length,
    subcategories: relevantControls.subcategories.length,
    thirdLevel: relevantControls.thirdLevel.length
  }), [currentPage, currentContext, relevantControls]);

  return {
    // Estado atual
    currentPage,
    currentContext,
    relevantControls,
    
    // Funções utilitárias
    isControlRelevant,
    
    // Estatísticas
    contextStats,
    
    // Debug
    debug: {
      pathname: location.pathname,
      detectedPage: currentPage,
      contextFound: !!currentContext
    }
  };
};
