/**
 * WikiHomePage - Página inicial da Wiki
 */

import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WikiSidebar } from '../components/WikiSidebar';
import { WikiSearch } from '../components/WikiSearch';
import { WikiDocCard } from '../components/WikiDocCard';
import { useWikiDocuments } from '../hooks/useWikiDocuments';
import { WikiService } from '../services/wikiService';
import { Skeleton } from "@/core/ui/library/skeleton";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { AlertCircle, BookOpen } from 'lucide-react';

export const WikiHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { data: docs, isLoading, error } = useWikiDocuments();
  
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Agrupar por categoria
  const categories = useMemo(() => {
    if (!docs) return {};
    return WikiService.groupByCategory(docs);
  }, [docs]);
  
  // Filtrar documentos
  const filteredDocs = useMemo(() => {
    if (!docs) return [];
    
    let filtered = docs;
    
    // Filtrar por categoria
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(doc => doc.category === selectedCategory);
    }
    
    // Filtrar por busca
    if (search) {
      filtered = WikiService.searchDocuments(filtered, search);
    }
    
    return filtered;
  }, [docs, selectedCategory, search]);
  
  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao carregar documentação: {(error as Error).message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="flex h-[calc(100vh-8rem)] overflow-hidden">
      {/* Sidebar */}
      {!isLoading && docs && (
        <WikiSidebar
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />
      )}
      
      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
                Documentação
              </h1>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                Wiki técnica centralizada do sistema
              </p>
            </div>
          </div>
          
          <WikiSearch value={search} onChange={setSearch} />
        </div>
        
        {/* Grid de Documentos */}
        <div className="flex-1 overflow-auto p-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : filteredDocs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map(doc => (
                <WikiDocCard
                  key={doc.id}
                  doc={doc}
                  onClick={() => navigate(`/configuracoes/wiki/${doc.id}`)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <BookOpen className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground">
                Nenhum documento encontrado
              </h3>
              <p className="text-sm text-muted-foreground/70">
                {search ? 'Tente ajustar os termos de busca' : 'Selecione uma categoria na sidebar'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WikiHomePage;
