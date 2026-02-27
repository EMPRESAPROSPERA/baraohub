/**
 * WikiDocumentPage - Visualizar documento individual
 */

import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { WikiViewer } from '../components/WikiViewer';
import { useWikiDocument } from '../hooks/useWikiDocuments';
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Skeleton } from "@/core/ui/library/skeleton";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { ArrowLeft, BookOpen, Calendar, FolderOpen, Tag } from 'lucide-react';

export const WikiDocumentPage: React.FC = () => {
  const { docId } = useParams<{ docId: string }>();
  const navigate = useNavigate();
  const { data: doc, isLoading } = useWikiDocument(docId!);
  
  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  
  if (!doc) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertDescription>
            Documento não encontrado
          </AlertDescription>
        </Alert>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => navigate('/configuracoes/wiki')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar para Wiki
        </Button>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/40 via-background to-muted/40 dark:from-muted/25 dark:via-background dark:to-muted/25 px-6 py-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/configuracoes/wiki')}
          className="mb-3"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg flex-shrink-0">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-foreground mb-2">
              {doc.title}
            </h1>
            
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                <FolderOpen className="h-3 w-3 mr-1" />
                {doc.category}
              </Badge>
              
              {doc.subcategory && (
                <Badge variant="secondary">
                  {doc.subcategory}
                </Badge>
              )}
              
              {doc.tags.slice(0, 5).map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  <Tag className="h-3 w-3 mr-1" />
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Conteúdo */}
      <WikiViewer 
        content={doc.content}
        className="flex-1"
      />
    </div>
  );
};

export default WikiDocumentPage;
