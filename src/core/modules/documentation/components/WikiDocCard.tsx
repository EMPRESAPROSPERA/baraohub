/**
 * WikiDocCard - Card de documento
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Calendar, FileText, Tag } from 'lucide-react';
import type { WikiDocument } from '../types';

interface WikiDocCardProps {
  doc: WikiDocument;
  onClick: () => void;
}

export const WikiDocCard: React.FC<WikiDocCardProps> = ({ doc, onClick }) => {
  return (
    <Card 
      className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1"
      onClick={onClick}
    >
      <CardHeader>
        <div className="flex items-start gap-2">
          <FileText className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base line-clamp-2">{doc.title}</CardTitle>
            <CardDescription className="line-clamp-2 mt-1">
              {doc.excerpt || 'Sem descrição'}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className="text-xs">
            {doc.category}
          </Badge>
          {doc.subcategory && (
            <Badge variant="secondary" className="text-xs">
              {doc.subcategory}
            </Badge>
          )}
        </div>
        
        {doc.tags && doc.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {doc.tags.slice(0, 3).map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                <Tag className="h-3 w-3 mr-1" />
                {tag}
              </Badge>
            ))}
            {doc.tags.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{doc.tags.length - 3}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};


