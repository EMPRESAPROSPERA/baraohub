/**
 * Hook para busca em documentos da Wiki
 */

import { useMemo } from 'react';
import { useWikiDocuments } from './useWikiDocuments';
import { WikiService } from '../services/wikiService';

export const useWikiSearch = (query: string) => {
  const { data: allDocs, isLoading } = useWikiDocuments();
  
  const results = useMemo(() => {
    if (!allDocs || !query || query.length < 2) {
      return allDocs || [];
    }
    
    console.log(`🔍 [useWikiSearch] Buscando por: "${query}"`);
    const found = WikiService.filterDocuments(allDocs, query);
    console.log(`✅ [useWikiSearch] ${found.length} resultados encontrados`);
    
    return found;
  }, [allDocs, query]);
  
  return {
    data: results,
    isLoading,
    total: results.length,
  };
};



























