/**
 * Wiki Service
 * 
 * Serviço para gerenciar documentação wiki
 */

import { supabase } from '@/integrations/supabase/client';
import { WikiDocument } from '../types';

export const WikiService = {
  /**
   * Lista todos os documentos
   */
  async listDocuments(): Promise<WikiDocument[]> {
    const { data, error } = await supabase
      .from('wiki_documents')
      .select('*')
      .order('title');

    if (error) {
      console.error('Erro ao listar documentos:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Retorna todos os documentos (alias para listDocuments)
   */
  async getAllDocuments(): Promise<WikiDocument[]> {
    return this.listDocuments();
  },

  /**
   * Busca um documento por slug
   */
  async getDocumentBySlug(slug: string): Promise<WikiDocument | null> {
    const { data, error } = await supabase
      .from('wiki_documents')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) {
      console.error('Erro ao buscar documento:', error);
      return null;
    }

    return data;
  },

  /**
   * Busca documentos por categoria
   */
  async getDocumentsByCategory(category: string): Promise<WikiDocument[]> {
    const { data, error } = await supabase
      .from('wiki_documents')
      .select('*')
      .eq('category', category)
      .order('title');

    if (error) {
      console.error('Erro ao buscar documentos por categoria:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Busca documentos no banco de dados por query
   */
  async searchDocuments(query: string): Promise<WikiDocument[]> {
    const { data, error } = await supabase
      .from('wiki_documents')
      .select('*')
      .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
      .order('title');

    if (error) {
      console.error('Erro ao buscar documentos:', error);
      return [];
    }

    return data || [];
  },

  /**
   * Filtra documentos em memória
   * @param documents Array de documentos para filtrar
   * @param query String de busca
   */
  filterDocuments(documents: WikiDocument[], query: string): WikiDocument[] {
    const lowerQuery = query.toLowerCase();
    
    return documents.filter(doc => 
      doc.title.toLowerCase().includes(lowerQuery) ||
      doc.content.toLowerCase().includes(lowerQuery) ||
      (doc.tags && doc.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
    );
  },

  /**
   * Agrupa documentos por categoria
   */
  groupByCategory(documents: WikiDocument[]): Record<string, WikiDocument[]> {
    return documents.reduce((acc, doc) => {
      const cat = doc.category || 'Outros';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(doc);
      return acc;
    }, {} as Record<string, WikiDocument[]>);
  }
};
