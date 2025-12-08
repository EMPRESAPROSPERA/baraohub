import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { RefreshCw, Wifi, WifiOff, AlertCircle, Database } from "lucide-react";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/client";

interface WhatsAppInstance {
  instance_name: string;
  is_active: boolean;
  status?: string;
  phone_number?: string;
  display_name?: string;
}

interface InstanceSelectorProps {
  instances: WhatsAppInstance[];
  activeInstance: WhatsAppInstance | null;
  onSelectInstance: (instance: WhatsAppInstance) => void;
  onRefresh?: () => void;
  loading?: boolean;
  className?: string;
}

export function InstanceSelector({
  instances,
  activeInstance,
  onSelectInstance,
  onRefresh,
  loading = false,
  className = ""
}: InstanceSelectorProps) {
  const [persistEnabled, setPersistEnabled] = useState<boolean>(true);
  const [persistLoading, setPersistLoading] = useState<boolean>(false);
  const fetchPersist = useCallback(async () => {
    try {
      setPersistLoading(true);
      const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/evo-proxy/persist/get`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          'apikey': SUPABASE_PUBLISHABLE_KEY,
        }
      });
      const json = await res.json().catch(() => ({ enabled: true }));
      setPersistEnabled(Boolean(json?.enabled));
    } catch {
      // manter default
    } finally {
      setPersistLoading(false);
    }
  }, []);

  const togglePersist = useCallback(async () => {
    try {
      setPersistLoading(true);
      const next = !persistEnabled;
      await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/evo-proxy/persist/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
          'apikey': SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ enabled: next })
      });
      setPersistEnabled(next);
    } catch {
      // sem interrupção de UI
    } finally {
      setPersistLoading(false);
    }
  }, [persistEnabled]);

  useEffect(() => { fetchPersist(); }, [fetchPersist]);
  
  const getStatusIcon = (instance: WhatsAppInstance) => {
    if (!instance.is_active) {
      return <WifiOff className="w-4 h-4 text-red-500" />;
    }
    
    switch (instance.status?.toLowerCase()) {
      case 'connected':
      case 'open':
        return <Wifi className="w-4 h-4 text-green-500" />;
      case 'connecting':
        return <RefreshCw className="w-4 h-4 text-yellow-500 animate-spin" />;
      default:
        return <AlertCircle className="w-4 h-4 text-muted-foreground dark:text-muted-foreground/70" />;
    }
  };

  const getStatusBadge = (instance: WhatsAppInstance) => {
    if (!instance.is_active) {
      return <Badge variant="destructive" className="text-xs">Inativa</Badge>;
    }
    
    switch (instance.status?.toLowerCase()) {
      case 'connected':
      case 'open':
        return <Badge variant="default" className="bg-green-500 text-xs">Conectada</Badge>;
      case 'connecting':
        return <Badge variant="secondary" className="text-xs">Conectando</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">Desconhecida</Badge>;
    }
  };

  const getDisplayText = (instance: WhatsAppInstance) => {
    const parts = [];
    
    if (instance.display_name) {
      parts.push(instance.display_name);
    } else {
      parts.push(instance.instance_name);
    }
    
    if (instance.phone_number) {
      parts.push(`(${instance.phone_number})`);
    }
    
    return parts.join(' ');
  };

  if (loading) {
    return (
      <div className={`instance-selector ${className}`}>
        <div className="p-4 border-b">
          <div className="animate-pulse">
            <div className="h-6 bg-muted dark:bg-muted/50 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-muted dark:bg-muted/50 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (instances.length === 0) {
    return (
      <div className={`instance-selector ${className}`}>
        <div className="p-4 border-b text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80 font-medium">
            Nenhuma instância encontrada
          </p>
          <p className="text-xs text-muted-foreground dark:text-muted-foreground/70 mt-1">
            Configure uma instância do WhatsApp
          </p>
          {onRefresh && (
            <Button 
              onClick={onRefresh} 
              size="sm" 
              variant="outline" 
              className="mt-2"
            >
              <RefreshCw className="w-4 h-4 mr-1" />
              Atualizar
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`instance-selector ${className}`}>
      <div className="p-4 border-b space-y-3">
        {/* Título */}
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm">Instância WhatsApp</h3>
          {onRefresh && (
            <Button 
              onClick={onRefresh} 
              size="sm" 
              variant="ghost"
              className="h-6 w-6 p-0"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Botão: salvar no banco (persist flag) */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground dark:text-muted-foreground/80">Salvar mensagens no banco</span>
          <Button
            onClick={togglePersist}
            size="sm"
            variant={persistEnabled ? 'default' : 'outline'}
            disabled={persistLoading}
            className={`h-6 px-2 ${persistEnabled ? 'bg-green-500 text-white' : ''}`}
            title={persistEnabled ? 'Desativar salvamento' : 'Ativar salvamento'}
          >
            <Database className="w-3 h-3 mr-1" />
            <span className="text-[11px]">{persistLoading ? '...' : (persistEnabled ? 'Ativo' : 'Inativo')}</span>
          </Button>
        </div>

        {/* Seletor de instância */}
        <Select
          value={activeInstance?.instance_name || ""}
          onValueChange={(value) => {
            const instance = instances.find(i => i.instance_name === value);
            if (instance) {
              onSelectInstance(instance);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Selecionar instância..." />
          </SelectTrigger>
          <SelectContent>
            {instances.map((instance) => (
              <SelectItem 
                key={instance.instance_name} 
                value={instance.instance_name}
                className="flex items-center gap-2"
              >
                <div className="flex items-center gap-2 w-full">
                  {getStatusIcon(instance)}
                  <span className="flex-1 truncate">
                    {getDisplayText(instance)}
                  </span>
                  {getStatusBadge(instance)}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Informações da instância ativa */}
        {activeInstance && (
          <div className="p-2 bg-muted/30 dark:bg-muted/20 rounded-lg text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground dark:text-muted-foreground/80">Status:</span>
              <div className="flex items-center gap-1">
                {getStatusIcon(activeInstance)}
                <span className="font-medium">
                  {activeInstance.status || 'Desconhecido'}
                </span>
              </div>
            </div>
            
            {activeInstance.phone_number && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground dark:text-muted-foreground/80">Número:</span>
                <span className="font-medium">
                  {activeInstance.phone_number}
                </span>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground dark:text-muted-foreground/80">Instância:</span>
              <span className="font-medium">
                {activeInstance.instance_name}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
