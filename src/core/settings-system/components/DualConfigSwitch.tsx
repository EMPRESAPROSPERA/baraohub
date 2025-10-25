/**
 * DualConfigSwitch - Toggle entre configurações Lovable e Custom
 * 
 * Permite ao usuário escolher qual fonte de configuração usar
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Switch } from '@/core/ui/library/switch';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
import { Settings2, Sparkles } from 'lucide-react';

export interface DualConfigSwitchProps {
  /** Modo ativo */
  mode: 'lovable' | 'custom';
  
  /** Callback ao trocar modo */
  onModeChange: (mode: 'lovable' | 'custom') => void;
  
  /** Se configurações Lovable estão disponíveis */
  lovableAvailable?: boolean;
  
  /** Se está processando a mudança */
  isChanging?: boolean;
}

/**
 * Switch para alternar entre configurações Lovable e Custom
 * 
 * @example
 * ```tsx
 * <DualConfigSwitch
 *   mode={activeMode}
 *   onModeChange={setActiveMode}
 *   lovableAvailable={true}
 * />
 * ```
 */
export function DualConfigSwitch({ 
  mode, 
  onModeChange, 
  lovableAvailable = true,
  isChanging = false
}: DualConfigSwitchProps) {
  const handleToggle = (checked: boolean) => {
    const newMode = checked ? 'custom' : 'lovable';
    onModeChange(newMode);
  };

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="text-lg">Fonte de Configuração</CardTitle>
              <Badge variant={mode === 'lovable' ? 'default' : 'secondary'}>
                {mode === 'lovable' ? (
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Lovable
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <Settings2 className="h-3 w-3" />
                    Custom
                  </span>
                )}
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Escolha entre configurações geradas automaticamente pelo Lovable ou configurações personalizadas
            </CardDescription>
          </div>
          
          <div className="flex items-center gap-3 ml-4">
            <span className="text-sm text-muted-foreground">
              {mode === 'lovable' ? 'Lovable' : 'Custom'}
            </span>
            <Switch
              checked={mode === 'custom'}
              onCheckedChange={handleToggle}
              disabled={isChanging || !lovableAvailable}
            />
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <Alert variant={mode === 'lovable' ? 'default' : 'default'} className="border-l-4">
          <AlertDescription className="flex items-start gap-2">
            {mode === 'lovable' ? (
              <>
                <Sparkles className="h-4 w-4 mt-0.5 text-blue-500" />
                <div>
                  <strong>Usando configurações do Lovable</strong>
                  <p className="text-sm text-muted-foreground mt-1">
                    As credenciais são gerenciadas automaticamente pelo Lovable e não podem ser editadas.
                    Ideal para ambientes de desenvolvimento e produção gerenciados pela plataforma.
                  </p>
                </div>
              </>
            ) : (
              <>
                <Settings2 className="h-4 w-4 mt-0.5 text-orange-500" />
                <div>
                  <strong>Usando configurações customizadas</strong>
                  <p className="text-sm text-muted-foreground mt-1">
                    Você pode editar as credenciais manualmente. Certifique-se de que as configurações
                    estão corretas para evitar problemas de conexão.
                  </p>
                </div>
              </>
            )}
          </AlertDescription>
        </Alert>
        
        {!lovableAvailable && (
          <Alert variant="destructive" className="mt-3">
            <AlertDescription>
              Configurações do Lovable não disponíveis. Apenas modo customizado está ativo.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}



