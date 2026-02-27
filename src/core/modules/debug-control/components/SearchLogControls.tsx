/**
 * 🔍 COMPONENTE DE BUSCA INTELIGENTE PARA CONTROLES DE LOG
 * 
 * @description Permite buscar controles por termo, contexto ou funcionalidade
 * @location src/modules/debug-control/components/SearchLogControls.tsx
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Search, Sparkles, TrendingUp, X, Zap } from 'lucide-react';
import { LOG_CONTEXTS, LOG_CONTROL_METADATA, searchLogControls } from '../config/logContexts';
import type { LogContextFilter } from '../types/logControl';

interface SearchLogControlsProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedContexts: string[];
  toggleContext: (contextId: string) => void;
  onSearchResults: (results: string[]) => void;
  onToggleFilters: () => void;
  isFiltersVisible: boolean;
}

export const SearchLogControls: React.FC<SearchLogControlsProps> = ({
  searchTerm,
  setSearchTerm,
  selectedContexts,
  toggleContext,
  onSearchResults,
  onToggleFilters,
  isFiltersVisible
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);

  // 🔍 Resultados da busca em tempo real
  const searchResults = useMemo(() => {
    const firstContext = selectedContexts[0] || 'all';
    const results = searchLogControls(searchTerm, firstContext, LOG_CONTROL_METADATA);
    return results;
  }, [searchTerm, selectedContexts]);

  // ✅ CORRIGIDO: Move a atualização de estado para useEffect
  useEffect(() => {
    onSearchResults(searchResults);
  }, [searchResults, onSearchResults]);

  // 🎯 Sugestões de busca baseadas no contexto
  const searchSuggestions = useMemo(() => {
    if (!searchTerm) return [];
    
    const suggestions = new Set<string>();
    
    // Buscar por palavras-chave
    Object.entries(LOG_CONTROL_METADATA).forEach(([controlId, meta]) => {
      meta.keywords.forEach(keyword => {
        if (keyword.toLowerCase().includes(searchTerm.toLowerCase())) {
          suggestions.add(keyword);
        }
      });
      
      meta.tags.forEach(tag => {
        if (tag.toLowerCase().includes(searchTerm.toLowerCase())) {
          suggestions.add(tag);
        }
      });
    });
    
    return Array.from(suggestions).slice(0, 6);
  }, [searchTerm]);

  // 🧹 Limpar busca
  const clearSearch = () => {
    setSearchTerm('');
    toggleContext('all');
    onSearchResults([]);
  };

  // 📱 Contextos selecionados
  const hasActiveContexts = !selectedContexts.includes('all') && selectedContexts.length > 0;

  return (
    <div className="mb-6">
      {/* 🎨 Header da Seção */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex items-center justify-center w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded shadow-sm">
            <Search className="h-3 w-3 text-white" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-foreground dark:text-foreground">Busca Inteligente</h3>
            <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Encontre controles de log rapidamente</p>
          </div>
        </div>
      </div>

      {/* 🔍 Barra de Busca Principal */}
      <div className="relative mb-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="🔍 Digite para buscar (ex: 'áudio', 'cache', 'whatsapp', 'performance')"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              className="w-full pl-10 pr-10 py-2.5 text-sm border-2 border-border/60 dark:border-border/40 rounded focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all duration-200 bg-background dark:bg-background shadow-sm hover:shadow-md"
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-muted-foreground dark:text-muted-foreground/80 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          
          {/* 🎯 Botão de Filtros - Agora mostra/oculta os filtros existentes */}
          <button
            onClick={onToggleFilters}
            className={`px-3 py-2.5 rounded border-2 transition-all duration-200 font-medium text-xs ${
              hasActiveContexts
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 border-blue-500 text-white shadow-md hover:shadow-lg' 
                : 'bg-background dark:bg-background border-border/60 dark:border-border/40 text-foreground dark:text-foreground hover:border-blue-300 hover:shadow-md'
            }`}
            title={isFiltersVisible ? "Ocultar Filtros de Contexto" : "Mostrar Filtros de Contexto"}
          >
            <div className="flex items-center gap-1.5">
              <Filter className="h-3 w-3" />
              <span className="hidden sm:inline">Filtros</span>
            </div>
          </button>
        </div>

        {/* 💡 Sugestões de Busca */}
        {showSuggestions && searchSuggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-background dark:bg-background border-2 border-gray-100 rounded shadow-xl z-20 overflow-hidden">
            <div className="p-3">
              <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground dark:text-muted-foreground/80">
                <span className="font-medium">Sugestões de busca:</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
                {searchSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setSearchTerm(suggestion);
                      setShowSuggestions(false);
                    }}
                    className="px-2.5 py-1.5 text-xs bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 rounded hover:from-blue-100 hover:to-indigo-100 transition-all duration-200 border border-blue-200 hover:border-blue-300 hover:shadow-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>



      {/* 📊 Resultados da Busca */}
      {searchTerm && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded p-3 mb-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="flex items-center justify-center w-5 h-5 bg-blue-500 rounded">
              <TrendingUp className="h-3 w-3 text-white" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-medium text-blue-800">
                {searchResults.length > 0 
                  ? `Encontrados ${searchResults.length} controles para "${searchTerm}"`
                  : `Nenhum controle encontrado para "${searchTerm}"`
                }
              </div>
              
              {hasActiveContexts && (
                <div className="text-xs text-blue-600 mt-0.5">
                  📍 Filtrado por contextos: <strong>{selectedContexts.filter(id => id !== 'all').length} selecionados</strong>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


    </div>
  );
};
