/**
 * ScriptsPage - Página de Scripts & Utilitários
 */

import React, { useMemo, useState } from 'react';
import { useScripts } from '../hooks/useScripts';
import { ScriptService } from '../services/scriptService';
import { ScriptCard } from '../components/ScriptCard';
import { WikiViewer } from '@/core/modules/documentation/components/WikiViewer';
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Skeleton } from "@/core/ui/library/skeleton";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { AlertCircle, FileCode, Search, X } from 'lucide-react';
import type { Script, ScriptCategory } from '../types';

export const ScriptsPage: React.FC = () => {
  const { data: scripts, isLoading, error } = useScripts();
  
  const [filter, setFilter] = useState<'all' | ScriptCategory>('all');
  const [search, setSearch] = useState('');
  const [viewingScript, setViewingScript] = useState<Script | null>(null);
  
  // Agrupar por subcategoria
  const categorized = useMemo(() => {
    if (!scripts) return {};
    
    let filtered = scripts;
    
    // Filtrar por tipo
    if (filter !== 'all') {
      filtered = filtered.filter(s => s.category === filter);
    }
    
    // Filtrar por busca
    if (search) {
      const lowerSearch = search.toLowerCase();
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(lowerSearch) ||
        s.description.toLowerCase().includes(lowerSearch) ||
        s.tags.some(tag => tag.toLowerCase().includes(lowerSearch))
      );
    }
    
    return ScriptService.groupBySubcategory(filtered);
  }, [scripts, filter, search]);
  
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Erro ao carregar scripts: {(error as Error).message}
        </AlertDescription>
      </Alert>
    );
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FileCode className="h-6 w-6" />
          Scripts & Utilitários
        </h2>
        <p className="text-sm text-muted-foreground">
          Scripts SQL, JavaScript e PowerShell organizados por categoria
        </p>
      </div>
      
      {/* Filtros */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Buscar scripts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={filter} onValueChange={(v: unknown) => setFilter(v)}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os Tipos</SelectItem>
            <SelectItem value="sql">SQL</SelectItem>
            <SelectItem value="javascript">JavaScript</SelectItem>
            <SelectItem value="powershell">PowerShell</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      {/* Scripts Agrupados */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : Object.keys(categorized).length > 0 ? (
        Object.entries(categorized)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([subcategory, subScripts]) => (
            <div key={subcategory} className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                {subcategory}
                <span className="text-sm text-muted-foreground">
                  ({subScripts.length})
                </span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {subScripts.map(script => (
                  <ScriptCard
                    key={script.id}
                    script={script}
                    onView={setViewingScript}
                  />
                ))}
              </div>
            </div>
          ))
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <FileCode className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">
            Nenhum script encontrado
          </h3>
          <p className="text-sm text-muted-foreground/70">
            Tente ajustar os filtros ou termos de busca
          </p>
        </div>
      )}
      
      {/* Dialog de Visualização */}
      <Dialog open={!!viewingScript} onOpenChange={() => setViewingScript(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <DialogTitle>{viewingScript?.name}</DialogTitle>
                <DialogDescription className="mt-1">
                  {viewingScript?.description}
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewingScript(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          
          {viewingScript && (
            <WikiViewer
              content={`\`\`\`${viewingScript.language}\n${viewingScript.content}\n\`\`\``}
              className="max-h-[60vh]"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};


