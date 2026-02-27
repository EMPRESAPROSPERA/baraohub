/**
 * WikiSidebar - Navegação por categorias
 */

import React from 'react';
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import type { WikiDocument } from '../types';
import { 
  AlertCircle, BookOpen, Box, Database, 
  FileCode, FileText, Layers, Settings 
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, unknown> = {
  'Sistema de Roles': Settings,
  'Migrações': Database,
  'Auditorias': AlertCircle,
  'Troubleshooting': AlertCircle,
  'Database': Database,
  'Core': Layers,
  'Módulos': Box,
  'API Reference': FileCode,
  'Guias': BookOpen,
  'Outros': FileText,
};

interface WikiSidebarProps {
  categories: Record<string, WikiDocument[]>;
  selected: string;
  onSelect: (category: string) => void;
}

export const WikiSidebar: React.FC<WikiSidebarProps> = ({
  categories,
  selected,
  onSelect
}) => {
  return (
    <div className="w-64 border-r border-border/60 dark:border-border/40 flex-shrink-0 bg-card/50 dark:bg-card/30">
      <ScrollArea className="h-full">
        <div className="p-3 space-y-1">
          {/* Todos */}
          <Button
            variant={selected === 'all' ? 'default' : 'ghost'}
            className="w-full justify-start"
            onClick={() => onSelect('all')}
          >
            <BookOpen className="h-4 w-4 mr-2" />
            Todos
            <Badge variant="secondary" className="ml-auto">
              {Object.values(categories).flat().length}
            </Badge>
          </Button>
          
          {/* Categorias */}
          {Object.entries(categories)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([category, docs]) => {
              const Icon = CATEGORY_ICONS[category] || FileText;
              const isSelected = selected === category;
              
              return (
                <Button
                  key={category}
                  variant={isSelected ? 'default' : 'ghost'}
                  className="w-full justify-start"
                  onClick={() => onSelect(category)}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  <span className="truncate flex-1 text-left">{category}</span>
                  <Badge variant="secondary" className="ml-auto">
                    {docs.length}
                  </Badge>
                </Button>
              );
            })}
        </div>
      </ScrollArea>
    </div>
  );
};


