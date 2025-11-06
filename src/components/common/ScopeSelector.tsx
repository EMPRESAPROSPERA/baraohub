/**
 * ScopeSelector Component
 * 
 * Selector de escopo para recursos multi-tenant.
 * Permite escolher entre: Global, Empresa específica, Grupo, ou Conjunto customizado.
 */

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useScopeOptions } from '@/hooks/useScopes';
import { Badge } from '@/components/ui/badge';
import { Globe, Building2, Users } from 'lucide-react';

interface ScopeSelectorProps {
  value?: string | null;
  onChange: (scopeId: string | null, isGlobal: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  required?: boolean;
}

export function ScopeSelector({
  value,
  onChange,
  label = 'Escopo de Visibilidade',
  description = 'Define quais empresas podem visualizar este recurso',
  disabled = false,
  required = false
}: ScopeSelectorProps) {
  const { options, isLoading } = useScopeOptions();

  const handleChange = (newValue: string) => {
    if (newValue === 'global') {
      onChange(null, true);
    } else {
      onChange(newValue, false);
    }
  };

  const currentValue = value || 'global';
  const selectedOption = options.find(opt => opt.value === currentValue);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="scope-selector" className="text-sm font-medium">
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
        
        {selectedOption && (
          <Badge variant={selectedOption.isGlobal ? 'default' : 'secondary'} className="text-xs">
            {selectedOption.isGlobal ? (
              <>
                <Globe className="w-3 h-3 mr-1" />
                Global
              </>
            ) : (
              <>
                <Building2 className="w-3 h-3 mr-1" />
                Restrito
              </>
            )}
          </Badge>
        )}
      </div>

      {description && (
        <p className="text-xs text-muted-foreground">
          {description}
        </p>
      )}

      <Select
        value={currentValue}
        onValueChange={handleChange}
        disabled={disabled || isLoading}
      >
        <SelectTrigger id="scope-selector" className="w-full">
          <SelectValue placeholder={isLoading ? 'Carregando...' : 'Selecione o escopo'} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex items-center space-x-2">
                {option.isGlobal ? (
                  <Globe className="w-4 h-4 text-primary" />
                ) : (
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                )}
                <div className="flex flex-col">
                  <span className="font-medium">{option.label}</span>
                  {'description' in option && (option as any).description && (
                    <span className="text-xs text-muted-foreground">
                      {(option as any).description}
                    </span>
                  )}
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!selectedOption?.isGlobal && (
        <div className="flex items-start space-x-2 p-2 bg-muted/50 rounded-md">
          <Users className="w-4 h-4 text-muted-foreground mt-0.5" />
          <div className="flex-1 text-xs text-muted-foreground">
            <strong>Escopo Restrito:</strong> Apenas usuários das empresas/grupos 
            incluídos neste escopo poderão visualizar este recurso.
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Badge simples para mostrar escopo atual
 */
interface ScopeBadgeProps {
  isGlobal: boolean;
  scopeName?: string;
}

export function ScopeBadge({ isGlobal, scopeName }: ScopeBadgeProps) {
  if (isGlobal) {
    return (
      <Badge variant="default" className="gap-1">
        <Globe className="w-3 h-3" />
        Global
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1">
      <Building2 className="w-3 h-3" />
      {scopeName || 'Restrito'}
    </Badge>
  );
}














