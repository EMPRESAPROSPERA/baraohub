/**
 * 🎯 COMPONENTE DE FILTROS DE CONTEXTO
 * 
 * @description Filtros visuais para organizar controles por contexto funcional
 * @location src/modules/debug-control/components/ContextFilters.tsx
 */

import React from 'react';
import { Filter, Layers, Target, X } from 'lucide-react';
import { LOG_CONTEXTS } from '../config/logContexts';
import type { LogContextFilter } from '../types/logControl';

interface ContextFiltersProps {
  selectedContexts: string[];
  toggleContext: (contextId: string) => void;
  isContextSelected: (contextId: string) => boolean;
  onClearFilters: () => void;
  showOnlyFilters?: boolean;
}

export const ContextFilters: React.FC<ContextFiltersProps> = ({
  selectedContexts,
  toggleContext,
  isContextSelected,
  onClearFilters,
  showOnlyFilters = true
}) => {
  const hasActiveContexts = !selectedContexts.includes('all') && selectedContexts.length > 0;

  return (
    <div className="mb-6">
      {/* 🎨 Header da Seção */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center justify-center w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-600 rounded-md shadow-sm">
            <Layers className="h-3 w-3 text-white" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-foreground dark:text-foreground">Filtros de Contexto</h3>
            <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Organize logs por área funcional</p>
          </div>
        </div>
      </div>

      {/* 🎯 Filtros Rápidos */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground dark:text-foreground">Contexto Ativo:</span>
        </div>
        
        {hasActiveContexts && (
          <button
            onClick={onClearFilters}
            className="px-2 py-1 text-xs bg-gradient-to-r from-gray-100 to-gray-200 text-muted-foreground dark:text-muted-foreground/80 rounded hover:from-gray-200 hover:to-gray-300 transition-all duration-200 border border-gray-300 hover:border-gray-400 flex items-center gap-1 shadow-sm hover:shadow-md"
          >
            <X className="h-2.5 w-2.5" />
            Limpar Filtros
          </button>
        )}
      </div>

                                                                                                                       {/* 🎨 Botões de Contexto - Só mostra quando showOnlyFilters = true */}
       {showOnlyFilters && (
         <div className="flex flex-col gap-2">
           {LOG_CONTEXTS.map((context) => {
             const isSelected = isContextSelected(context.id);
             return (
               <button
                 key={context.id}
                 onClick={() => toggleContext(context.id)}
                 className={`group relative w-full p-2.5 rounded border-2 text-left transition-all duration-300 hover:shadow-md overflow-hidden ${
                   isSelected
                     ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white border-purple-500 shadow-lg'
                     : 'bg-background dark:bg-background text-foreground dark:text-foreground border-border/60 dark:border-border/40 hover:border-purple-300 hover:bg-purple-50'
                 }`}
                 title={context.description}
               >
                 {/* 🎨 Background Pattern para contexto ativo */}
                 {isSelected && (
                   <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-pink-600/20 opacity-50" />
                 )}
                 
                 <div className="relative z-10">
                   <div className="flex items-center gap-3">
                     <div className={`flex items-center justify-center w-7 h-7 rounded ${
                       isSelected 
                         ? 'bg-white/20 backdrop-blur-sm' 
                         : 'bg-muted/50 dark:bg-muted/30 group-hover:bg-purple-100'
                     }`}>
                       <span className={`text-base ${isSelected ? 'text-white' : 'text-muted-foreground dark:text-muted-foreground/80 group-hover:text-purple-600'}`}>
                         {context.icon}
                       </span>
                     </div>
                     
                     <div className="flex-1 min-w-0">
                       <div className={`font-semibold text-xs mb-0.5 ${isSelected ? 'text-white' : 'text-gray-800'}`}>
                         {context.name}
                       </div>
                       <div className={`text-xs opacity-90 ${isSelected ? 'text-purple-100' : 'text-gray-600'}`}>
                         {context.description}
                       </div>
                     </div>

                     {/* 🎯 Indicador de seleção */}
                     {isSelected && (
                       <div className="flex items-center justify-center w-5 h-5 bg-white/20 rounded-full">
                         <div className="w-2 h-2 bg-background dark:bg-background rounded-full shadow-sm" />
                       </div>
                     )}
                   </div>
                 </div>
               </button>
             );
           })}
         </div>
       )}

      {/* 📍 Contextos Ativos Detalhados - Só mostra quando showOnlyFilters = false */}
      {!showOnlyFilters && hasActiveContexts && (
        <div className="mt-4">
          <div className="bg-background dark:bg-background border border-border/60 dark:border-border/40 rounded-lg p-4 shadow-sm">
            {/* Header simples */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-6 h-6 bg-blue-500 rounded-md flex items-center justify-center">
                <span className="text-white text-xs">🎯</span>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-foreground dark:text-foreground text-sm">Contextos Selecionados</h4>
                <p className="text-muted-foreground dark:text-muted-foreground/80 text-xs">
                  {selectedContexts.filter(id => id !== 'all').length} contextos ativos
                </p>
              </div>
            </div>
            
            {/* Lista de contextos */}
            <div className="space-y-2 mb-3">
              {selectedContexts.filter(id => id !== 'all').map((contextId, index) => {
                const context = LOG_CONTEXTS.find(c => c.id === contextId);
                return (
                  <div key={index} className="flex items-center gap-2 p-2 bg-muted/30 dark:bg-muted/20 rounded border">
                    <span className="text-sm">{context?.icon}</span>
                    <span className="text-xs font-medium text-foreground dark:text-foreground">{context?.name}</span>
                  </div>
                );
              })}
            </div>
            
            {/* Estatísticas compactas */}
            <div className="grid grid-cols-2 gap-2">
              <div className="text-center p-2 bg-blue-50 rounded border">
                <div className="text-lg font-bold text-blue-700">
                  {selectedContexts.filter(id => id !== 'all').reduce((total, contextId) => {
                    const context = LOG_CONTEXTS.find(c => c.id === contextId);
                    return total + (context?.relevantCategories.length || 0);
                  }, 0)}
                </div>
                <div className="text-xs text-blue-600">Categorias</div>
              </div>
              
              <div className="text-center p-2 bg-green-50 rounded border">
                <div className="text-lg font-bold text-green-700">
                  {selectedContexts.filter(id => id !== 'all').reduce((total, contextId) => {
                    const context = LOG_CONTEXTS.find(c => c.id === contextId);
                    return total + (context?.relevantCategories.length || 0) + (context?.relevantSubcategories.length || 0) + (context?.relevantThirdLevel.length || 0);
                  }, 0)}
                </div>
                <div className="text-xs text-green-600">Controles</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
