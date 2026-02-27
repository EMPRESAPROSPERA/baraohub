/**
 * LovableConfigField - Campo de configura��o Lovable com visualiza��o e c�pia
 * 
 * Componente especializado para exibir campos read-only do Lovable
 * com suporte a show/hide para campos sens�veis e bot�o de copiar
 */

import React, { useState } from 'react';
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Check, Copy, Eye, EyeOff, Info } from 'lucide-react';
import { toast } from 'sonner';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/core/ui/library/tooltip";

interface LovableConfigFieldProps {
  /** Nome do campo */
  label: string;
  
  /** Valor do campo */
  value: string | number | boolean;
  
  /** Se � um campo sens�vel (password) */
  sensitive?: boolean;
  
  /** Descri��o/ajuda do campo */
  description?: string;
  
  /** Tipo do campo para formata��o */
  type?: 'text' | 'url' | 'key' | 'boolean' | 'number';
  
  /** Se deve destacar o campo */
  highlighted?: boolean;
}

/**
 * Campo read-only para configura��es Lovable
 * 
 * Inclui:
 * - Show/hide para campos sens�veis
 * - Bot�o de copiar
 * - Tooltip com descri��o
 * - Formata��o visual apropriada
 * 
 * @example
 * ```tsx
 * <LovableConfigField
 *   label="API Key"
 *   value="eyJhbGciOi..."
 *   sensitive
 *   description="Chave p�blica an�nima"
 * />
 * ```
 */
export function LovableConfigField({
  label,
  value,
  sensitive = false,
  description,
  type = 'text',
  highlighted = false
}: LovableConfigFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  // Converter valor para string
  const stringValue = String(value || '');

  // Mascarar valor se sens�vel e n�o vis�vel
  const displayValue = sensitive && !isVisible 
    ? '�'.repeat(Math.min(stringValue.length, 40))
    : stringValue;

  // Copiar para clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(stringValue);
      setCopied(true);
      toast.success(`${label} copiado!`);
      
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Erro ao copiar');
    }
  };

  // Formata��o de valor por tipo
  const getFormattedValue = () => {
    if (type === 'boolean') {
      return value ? 'Sim' : 'N�o';
    }
    if (type === 'url') {
      return (
        <a 
          href={stringValue} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {displayValue}
        </a>
      );
    }
    return displayValue;
  };

  return (
    <div 
      className={`space-y-2 p-3 rounded-lg border transition-colors ${
        highlighted 
          ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800' 
          : 'bg-muted/30 dark:bg-muted/20 dark:bg-gray-900/50 border-border/60 dark:border-border/40 dark:border-gray-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Label className="text-sm font-medium flex items-center gap-1">
            {label}
            {description && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="text-xs">{description}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </Label>
          
          {sensitive && (
            <Badge variant="outline" className="text-xs">
              Sens�vel
            </Badge>
          )}
        </div>

        {/* Bot�es de a��o */}
        <div className="flex items-center gap-1">
          {sensitive && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsVisible(!isVisible)}
              className="h-7 w-7 p-0"
              title={isVisible ? 'Ocultar' : 'Visualizar'}
            >
              {isVisible ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 w-7 p-0"
            title="Copiar"
            disabled={copied}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-green-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Valor do campo */}
      <div 
        className={`text-sm font-mono break-all ${
          type === 'boolean' ? 'font-sans' : ''
        } ${
          sensitive && !isVisible 
            ? 'text-gray-400 dark:text-muted-foreground dark:text-muted-foreground/80 select-none' 
            : 'text-foreground'
        }`}
      >
        {getFormattedValue()}
      </div>

      {/* Descri��o adicional */}
      {description && !sensitive && (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}



