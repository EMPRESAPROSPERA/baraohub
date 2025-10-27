/**
 * WikiViewer - Renderizador de Markdown com syntax highlighting
 * 
 * Usando highlighting CSS puro para evitar problemas de dependências
 */

import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import remarkGfm from 'remark-gfm';

interface WikiViewerProps {
  content: string;
  className?: string;
}

export const WikiViewer: React.FC<WikiViewerProps> = ({ content, className }) => {
  return (
    <ScrollArea className={className}>
      <div className="prose prose-sm dark:prose-invert max-w-none p-6">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            code({ node, inline, className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '');
              
              return !inline ? (
                <pre className="bg-slate-900 text-slate-100 dark:bg-slate-950 rounded-lg p-4 overflow-x-auto">
                  <code className={`language-${match?.[1] || 'text'} text-sm`} {...props}>
                    {children}
                  </code>
                </pre>
              ) : (
                <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-sm" {...props}>
                  {children}
                </code>
              );
            },
            table({ children }) {
              return (
                <div className="overflow-x-auto my-4">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                    {children}
                  </table>
                </div>
              );
            },
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </ScrollArea>
  );
};


