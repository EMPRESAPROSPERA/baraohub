/**
 * Hook para gerenciar documentos da Wiki
 */

import { useQuery } from '@tanstack/react-query';
import { WikiService } from '../services/wikiService';
import type { WikiDocument } from '../types';

export const useWikiDocuments = () => {
  return useQuery({
    queryKey: ['wiki-documents'],
    queryFn: async (): Promise<WikiDocument[]> => {
      console.log('📚 [useWikiDocuments] Carregando documentos...');
      const docs = await WikiService.getAllDocuments();
      console.log(`✅ [useWikiDocuments] ${docs.length} documentos carregados`);
      return docs;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000,    // 10 minutos
  });
};

export const useWikiDocument = (docId: string) => {
  const { data: allDocs } = useWikiDocuments();
  
  return {
    data: allDocs?.find(doc => doc.id === docId),
    isLoading: !allDocs,
  };
};



























