/**
 * ScriptCard - Card de script com ações
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { AlertTriangle, Check, Copy, Eye, FileCode, Play } from 'lucide-react';
import { ScriptService } from '../services/scriptService';
import type { Script } from '../types';
import { toast } from 'sonner';

interface ScriptCardProps {
  script: Script;
  onView: (script: Script) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  sql: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
  javascript: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700',
  powershell: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700',
};

export const ScriptCard: React.FC<ScriptCardProps> = ({ script, onView }) => {
  const [copied, setCopied] = useState(false);
  const [executing, setExecuting] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(script.content);
    setCopied(true);
    toast.success('Script copiado para a área de transferência!');
    setTimeout(() => setCopied(false), 2000);
  };
  
  const handleExecute = async () => {
    if (!script.is_safe_to_execute) {
      toast.error('Este script não pode ser executado diretamente no navegador por segurança. Copie e execute manualmente.');
      return;
    }
    
    setExecuting(true);
    toast.info('Executando script...');
    
    try {
      const result = await ScriptService.executeScript(script);
      
      if (result.success) {
        toast.success('Script executado com sucesso! Veja o console para detalhes.');
        console.log('📦 [Resultado da execução]:', result.output);
      } else {
        toast.error(`Erro ao executar script`);
        console.error('❌ [Erro na execução]:', result.output);
      }
    } catch (error) {
      toast.error('Erro inesperado ao executar script');
      console.error('❌ [Erro inesperado]:', error);
    } finally {
      setExecuting(false);
    }
  };
  
  return (
    <Card className="group hover:shadow-lg transition-all hover:-translate-y-1">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            <FileCode className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base line-clamp-1">
                {script.name}
              </CardTitle>
              <CardDescription className="line-clamp-2 mt-1">
                {script.description}
              </CardDescription>
            </div>
          </div>
          
          <Badge 
            variant="outline" 
            className={`flex-shrink-0 ${CATEGORY_COLORS[script.category] || ''}`}
          >
            {script.category}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Tags */}
        {script.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {script.tags.slice(0, 4).map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
            {script.tags.length > 4 && (
              <Badge variant="secondary" className="text-xs">
                +{script.tags.length - 4}
              </Badge>
            )}
          </div>
        )}
        
        {/* Ações */}
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleCopy}
            className="flex-1"
          >
            {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
            {copied ? 'Copiado!' : 'Copiar'}
          </Button>
          
          {script.is_safe_to_execute ? (
            <Button
              size="sm"
              onClick={handleExecute}
              disabled={executing}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              <Play className={`h-4 w-4 mr-1 ${executing ? 'animate-spin' : ''}`} />
              {executing ? 'Executando...' : 'Executar'}
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              disabled
              className="flex-1"
              title="Script deve ser executado manualmente (SQL Editor ou Terminal)"
            >
              <AlertTriangle className="h-4 w-4 mr-1" />
              Manual
            </Button>
          )}
          
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onView(script)}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Subcategoria */}
        <div className="pt-2 border-t border-border/50">
          <Badge variant="outline" className="text-xs">
            {script.subcategory}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};


