/**
 * WikiViewer Component
 * 
 * Visualizador de documentação wiki
 */

import React from 'react';
import { Card } from "@/core/ui/library/card";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export interface WikiViewerProps {
  content: string;
  title?: string;
  className?: string;
}

export const WikiViewer: React.FC<WikiViewerProps> = ({ content, title, className }) => {
  return (
    <Card className={`p-6 ${className || ''}`}>
      {title && (
        <h1 className="text-3xl font-bold mb-6">{title}</h1>
      )}
      <div className="prose dark:prose-invert max-w-none">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {content}
        </ReactMarkdown>
      </div>
    </Card>
  );
};
