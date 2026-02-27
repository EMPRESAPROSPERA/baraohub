/**
 * 🚀 HOOK DE MAPEAMENTO AUTOMÁTICO DE DEBUG
 * 
 * @description Integra o sistema de menu com mapeamento automático de debug
 * @location src/modules/debug-control/hooks/useAutoDebugMapping.ts
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { autoMappingManager } from '../utils/autoMapping';
import { RealMenuIntegrator } from '../utils/realMenuIntegration';
import type { 
  AutoDebugMapping, 
  LogContextFilter,
  LogContextFilter as LogContextFilterType 
} from '../types/logControl';
import type { ContentMenuItem } from '@/core/modules/page-system';

/**
 * 🎯 Hook para mapeamento automático de debug com menu real
 */
export const useAutoDebugMapping = (menuItems: ContentMenuItem[]) => {
  const [autoMappings, setAutoMappings] = useState<AutoDebugMapping[]>([]);
  const [debugContexts, setDebugContexts] = useState<LogContextFilterType[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // 🔒 REFs para controle de estado
  const menuItemsRef = useRef<ContentMenuItem[]>([]);
  const hasInitializedRef = useRef(false);
  const isProcessingRef = useRef(false);

  /**
   * 🔄 Gera mapeamentos automáticos usando o integrador real
   */
  const generateMappings = useCallback(async () => {
    // 🚫 Múltiplas proteções contra execução simultânea
    if (isGenerating || isProcessingRef.current) {
      console.log('🔄 Já está processando, pulando...');
      return;
    }
    
    // 🔒 Marca como processando
    isProcessingRef.current = true;
    setIsGenerating(true);
    
    try {
      console.log('🚀 Iniciando geração de mapeamentos com menu real...');
      
      // 🎯 USA O INTEGRADOR REAL DO MENU
      const { debugMappings, debugContexts: contexts } = RealMenuIntegrator.analyzeRealMenu(menuItems);
      
      setAutoMappings(debugMappings);
      setDebugContexts(contexts);
      
      // Atualiza timestamp
      setLastUpdate(new Date());
      
      console.log('✅ Mapeamentos automáticos gerados com menu real:', {
        mappings: debugMappings.length,
        contexts: contexts.length,
        timestamp: new Date().toISOString()
      });
      
      // 📊 Log detalhado dos mapeamentos
      debugMappings.forEach(mapping => {
        console.log(`🔍 Mapeamento: ${mapping.menuPath} (${mapping.type}) - Profundidade: ${mapping.depth}`);
        console.log(`   Categorias: ${mapping.autoCategories.join(', ')}`);
        console.log(`   Subcategorias: ${mapping.autoSubcategories.join(', ')}`);
        console.log(`   Terceiro nível: ${mapping.autoThirdLevel.join(', ')}`);
      });
      
    } catch (error) {
      console.error('❌ Erro ao gerar mapeamentos automáticos:', error);
      
      // 🔄 Fallback para o sistema mock se houver erro
      console.log('🔄 Tentando fallback com sistema mock...');
      try {
        const mappings = autoMappingManager.generateAutoMappings(menuItems);
        const contexts = autoMappingManager.convertToDebugContexts(mappings);
        
        setAutoMappings(mappings);
        setDebugContexts(contexts);
        setLastUpdate(new Date());
        
        console.log('✅ Fallback executado com sucesso');
      } catch (fallbackError) {
        console.error('❌ Fallback também falhou:', fallbackError);
      }
    } finally {
      setIsGenerating(false);
      isProcessingRef.current = false;
    }
  }, [menuItems]);

  /**
   * 🔄 Atualiza mapeamentos quando o menu muda
   * ✅ CORRIGIDO: Evita loops infinitos com múltiplas proteções
   */
  useEffect(() => {
    console.log('🔍 useEffect executado:', {
      menuItemsLength: menuItems.length,
      hasInitialized: hasInitializedRef.current,
      isProcessing: isProcessingRef.current,
      autoMappingsLength: autoMappings.length
    });
    
    // 🚫 Proteção 1: Só executa se os menuItems realmente mudaram
    const menuItemsString = JSON.stringify(menuItems.map(item => ({
      id: item.id,
      label: item.label,
      hasChildren: !!(item.children && item.children.length > 0)
    })));
    const previousString = JSON.stringify(menuItemsRef.current.map(item => ({
      id: item.id,
      label: item.label,
      hasChildren: !!(item.children && item.children.length > 0)
    })));
    
    if (menuItemsString === previousString) {
      console.log('🔄 Menu não mudou, pulando...');
      return; // Não mudou, não executa
    }
    
    // 🚫 Proteção 2: Só executa uma vez na inicialização
    if (hasInitializedRef.current && menuItems.length === 0) {
      console.log('🔄 Já inicializado e menu vazio, pulando...');
      return;
    }
    
    // 🚫 Proteção 3: Não executa se já está processando
    if (isProcessingRef.current) {
      console.log('🔄 Já está processando, pulando...');
      return;
    }
    
    // 🚫 Proteção 4: Não executa se já tem mapeamentos
    if (hasInitializedRef.current && autoMappings.length > 0) {
      console.log('🔄 Já tem mapeamentos, pulando...');
      return;
    }
    
    console.log('🔄 Menu mudou, gerando novos mapeamentos com integrador real...');
    
    // ✅ Atualiza a referência ANTES de executar
    menuItemsRef.current = [...menuItems];
    
    if (menuItems.length > 0) {
      hasInitializedRef.current = true;
      // 🔄 Executa de forma assíncrona para evitar bloqueios
      setTimeout(() => {
        generateMappings();
      }, 100); // Pequeno delay para estabilizar
    }
  }, [menuItems, autoMappings.length, generateMappings]);

  /**
   * 📊 Estatísticas dos mapeamentos
   */
  const stats = useMemo(() => {
    const totalItems = autoMappings.length;
    const byType = autoMappings.reduce((acc, mapping) => {
      acc[mapping.type] = (acc[mapping.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byDepth = autoMappings.reduce((acc, mapping) => {
      acc[mapping.depth] = (acc[mapping.depth] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);
    
    return {
      total: totalItems,
      byType,
      byDepth,
      lastUpdate
    };
  }, [autoMappings, lastUpdate]);

  /**
   * 🔍 Busca mapeamentos por critérios
   */
  const findMappings = useCallback((
    criteria: {
      type?: string;
      depth?: number;
      hasChildren?: boolean;
      searchTerm?: string;
    }
  ) => {
    return autoMappings.filter(mapping => {
      if (criteria.type && mapping.type !== criteria.type) return false;
      if (criteria.depth !== undefined && mapping.depth !== criteria.depth) return false;
      if (criteria.hasChildren !== undefined) {
        const hasChildren = mapping.menuPath.includes('.');
        if (hasChildren !== criteria.hasChildren) return false;
      }
      if (criteria.searchTerm) {
        const text = `${mapping.menuPath} ${mapping.type}`.toLowerCase();
        if (!text.includes(criteria.searchTerm.toLowerCase())) return false;
      }
      return true;
    });
  }, [autoMappings]);

  /**
   * 📋 Obtém contexto de debug por caminho do menu
   */
  const getDebugContextByPath = useCallback((menuPath: string) => {
    return debugContexts.find(context => 
      context.pages.includes(menuPath) || 
      context.pages.some(page => menuPath.startsWith(page))
    );
  }, [debugContexts]);

  /**
   * 🔄 Força regeneração dos mapeamentos
   */
  const regenerateMappings = useCallback(() => {
    hasInitializedRef.current = false;
    setAutoMappings([]);
    setDebugContexts([]);
    generateMappings();
  }, [generateMappings]);

  /**
   * 📊 Obtém resumo dos mapeamentos
   */
  const getMappingSummary = useCallback(() => {
    const summary = {
      total: autoMappings.length,
      types: Object.entries(stats.byType).map(([type, count]) => ({
        type,
        count,
        percentage: Math.round((count / stats.total) * 100)
      })),
      depths: Object.entries(stats.byDepth).map(([depth, count]) => ({
        depth: Number(depth),
        count,
        percentage: Math.round((count / stats.total) * 100)
      })).sort((a, b) => a.depth - b.depth),
      lastUpdate: lastUpdate?.toISOString()
    };
    
    return summary;
  }, [autoMappings.length, stats, lastUpdate]);

  return {
    // Estado
    autoMappings,
    debugContexts,
    isGenerating,
    lastUpdate,
    
    // Ações
    generateMappings,
    regenerateMappings,
    
    // Busca e filtros
    findMappings,
    getDebugContextByPath,
    
    // Estatísticas
    stats,
    getMappingSummary
  };
};

/**
 * 🎯 Hook para contexto específico de debug
 */
export const useDebugContext = (menuPath: string) => {
  const [context, setContext] = useState<LogContextFilterType | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadContext = useCallback(async () => {
    setIsLoading(true);
    
    try {
      // Simula carregamento do contexto
      // Na implementação real, isso viria do sistema de mapeamento
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Por enquanto, retorna contexto mock
      const mockContext: LogContextFilterType = {
        id: `${menuPath}_context`,
        name: menuPath.split('.').pop() || menuPath,
        description: `Contexto automático para ${menuPath}`,
        icon: '🔍',
        pages: [menuPath],
        relevantCategories: ['messageDebugEnabled'],
        relevantSubcategories: ['apiCallsEnabled'],
        relevantThirdLevel: ['apiCallsDetailsEnabled']
      };
      
      setContext(mockContext);
      
    } catch (error) {
      console.error('❌ Erro ao carregar contexto:', error);
    } finally {
      setIsLoading(false);
    }
  }, [menuPath]);

  useEffect(() => {
    if (menuPath) {
      loadContext();
    }
  }, [menuPath, loadContext]);

  return {
    context,
    isLoading,
    reload: loadContext
  };
};
